"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/*
 * Hanging ID card with a flexible two-strap woven lanyard.
 *
 * Physics (two decoupled, continuous layers):
 * 1) Card & ring motion: coupled 2D spring + physical pendulum with generous
 *    progressive pull resistance (Math.tanh) so users can drag far in any
 *    direction and hold cleanly, then release for a natural diminishing swing.
 * 2) Lanyard straps: two passive 12-segment Verlet cloth chains pinned between
 *    relaxed overhead anchors and the moving crimp cap. There is NO binary
 *    taut/slack switch, NO forced outward V ballooning, and NO early teleport
 *    to rest — waves travel continuously through zero-crossings, the crimp cap
 *    aligns to the real incoming cloth tangent, and the animation sleeps only
 *    after both velocity and strap deviation from rest are sub-pixel.
 *
 * Optics: glossy reflection tracks a fixed studio key light relative to the
 * card's tilted surface normal (pitch, yaw, roll), calm at rest and refined on
 * motion — never a flashy cursor-glued filter.
 */

type Vec = { x: number; y: number };
type Node = Vec & { px: number; py: number };

/** Header-local coordinates: origin at the header's top centre, y grows down. */
const RING_Y = 92;
const CLIP_DROP = 22;
const CARD_TOP = RING_Y + CLIP_DROP;
/** Relaxed overhead spacing mimics a natural lanyard drape rather than a sharp wide V. */
const ANCHOR_X = 44;
const ANCHOR_Y = -210;
const SEGMENTS = 12;

const STRAP_BASE_W = 12;
const CAP_DEPTH = 13;
const STRAP_GAP = 4.5;
const MIN_STRAP_SEP = STRAP_BASE_W * 0.94;
const CARD_RATIO = 816 / 1280;

const STEP = 1 / 120;
const GRAVITY = 2600;
const STRAP_GRAVITY = 2400;
const ROPE_ITERS = 8;

/** Pendulum-weighted restoring constants (brisk catch, silky diminishing sway). */
const K_X = 105;
const C_X = 4.8;
const K_Y = 155;
const C_Y = 8.4;
const RUBBER_HARDEN = 0.000003;
const C_PHI = 3.2;
const MAX_SWING = (54 * Math.PI) / 180;
const MIN_RY = -84;

const STRAP_TEXT = "FADD GRAPHICS  •  ".repeat(8);
const CARD_RADIUS_STYLE = { borderRadius: "4.84% / 7.6%" } as const;

/** Unified overhead studio key light (upper-left, forward). Drives gloss, rim, and all shadows. */
const LIGHT_X = -0.32;
const LIGHT_Y = -0.48;
const LIGHT_Z = Math.sqrt(1 - LIGHT_X * LIGHT_X - LIGHT_Y * LIGHT_Y);
const SHADOW_DIR_X = -LIGHT_X / LIGHT_Z;
const SHADOW_DIR_Y = -LIGHT_Y / LIGHT_Z;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function elastic(value: number, softLimit: number) {
  return softLimit * Math.tanh(value / softLimit);
}

function makeChain(anchor: Vec, end: Vec): Node[] {
  const nodes: Node[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const x = anchor.x + (end.x - anchor.x) * t;
    const y = anchor.y + (end.y - anchor.y) * t;
    nodes.push({ x, y, px: x, py: y });
  }
  return nodes;
}

/** Catmull-Rom spline rendered as smooth cubic Bezier segments. */
function smoothPath(points: Vec[], reverse = false) {
  const pts = reverse ? [...points].reverse() : points;
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function capEndpoints(rx: number, ry: number, capAngleOverride?: number) {
  const pivotX = rx;
  const pivotY = RING_Y + ry;
  const anchorL: Vec = { x: -ANCHOR_X, y: ANCHOR_Y };
  const anchorR: Vec = { x: ANCHOR_X, y: ANCHOR_Y };

  let bx: number;
  let by: number;
  if (capAngleOverride !== undefined) {
    bx = Math.sin(capAngleOverride);
    by = -Math.cos(capAngleOverride);
  } else {
    let vxL = anchorL.x - pivotX;
    let vyL = anchorL.y - pivotY;
    const lenL = Math.hypot(vxL, vyL) || 1;
    vxL /= lenL;
    vyL /= lenL;

    let vxR = anchorR.x - pivotX;
    let vyR = anchorR.y - pivotY;
    const lenR = Math.hypot(vxR, vyR) || 1;
    vxR /= lenR;
    vyR /= lenR;

    bx = vxL + vxR;
    by = vyL + vyR;
    const bLen = Math.hypot(bx, by);
    if (bLen < 1e-3) {
      bx = 0;
      by = -1;
    } else {
      bx /= bLen;
      by /= bLen;
    }
  }

  const nx = -by;
  const ny = bx;
  const baseX = pivotX + bx * CAP_DEPTH;
  const baseY = pivotY + by * CAP_DEPTH;

  return {
    anchorL,
    anchorR,
    endL: { x: baseX - nx * STRAP_GAP, y: baseY - ny * STRAP_GAP },
    endR: { x: baseX + nx * STRAP_GAP, y: baseY + ny * STRAP_GAP },
    capAngle: Math.atan2(bx, -by),
    capDeg: (Math.atan2(bx, -by) * 180) / Math.PI,
  };
}

function stepStrapChain(chain: Node[], anchor: Vec, end: Vec, h2: number) {
  chain[0].x = anchor.x;
  chain[0].y = anchor.y;
  chain[0].px = anchor.x;
  chain[0].py = anchor.y;
  chain[SEGMENTS].x = end.x;
  chain[SEGMENTS].y = end.y;
  chain[SEGMENTS].px = end.x;
  chain[SEGMENTS].py = end.y;

  const chord = Math.hypot(end.x - anchor.x, end.y - anchor.y) || 1;
  // Continuous tension scalar: never switches abruptly between taut and slack.
  const stretch = Math.max(0, chord - REST_ROPE_LEN);
  const tension = 1 - Math.exp(-stretch / 52);
  const segLen = Math.max(REST_SEG_LEN, chord / SEGMENTS);
  // Soft cloth compliance lets transverse waves travel continuously even across ry = 0.
  const stiffness = 0.84 + tension * 0.14;
  const bendStiff = 0.12;

  for (let i = 1; i < SEGMENTS; i++) {
    const p = chain[i];
    const t = i / SEGMENTS;
    // Lower links carry higher inertia so wave lag ripples naturally toward the clip,
    // while realistic fabric drag prevents endless bungee oscillation when held still.
    const damp = 0.962 + t * 0.012;
    const vx = clamp((p.x - p.px) * damp, -30, 30);
    const vy = clamp((p.y - p.py) * damp, -30, 30);
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + STRAP_GRAVITY * (0.7 + t * 0.5) * h2;
  }

  for (let it = 0; it < ROPE_ITERS; it++) {
    for (let i = 0; i < SEGMENTS; i++) {
      const a = chain[i];
      const b = chain[i + 1];
      const invA = i === 0 ? 0 : 1;
      const invB = i + 1 === SEGMENTS ? 0 : 1;
      const w = invA + invB;
      if (!w) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1e-6;
      const diff = ((dist - segLen) / (dist * w)) * stiffness;
      a.x += dx * diff * invA;
      a.y += dy * diff * invA;
      b.x -= dx * diff * invB;
      b.y -= dy * diff * invB;
    }

    // Gentle fabric stiffness prevents sharp sawtooth folds while preserving wave flow.
    for (let i = 0; i < SEGMENTS - 1; i++) {
      const a = chain[i];
      const c = chain[i + 2];
      const invA = i === 0 ? 0 : 1;
      const invC = i + 2 === SEGMENTS ? 0 : 1;
      const w = invA + invC;
      if (!w) continue;
      const minLen = segLen * 1.66;
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const dist = Math.hypot(dx, dy) || 1e-6;
      if (dist < minLen) {
        const diff = ((dist - minLen) / (dist * w)) * bendStiff;
        a.x += dx * diff * invA;
        a.y += dy * diff * invA;
        c.x -= dx * diff * invC;
        c.y -= dy * diff * invC;
      }
    }

    // Keep cloth physically above the crimp cap so straps never cross onto the card face.
    const maxY = end.y - 3;
    for (let i = 1; i < SEGMENTS; i++) {
      if (chain[i].y > maxY) chain[i].y = maxY;
    }
  }

  return chord / REST_ROPE_LEN;
}

/** Keeps left/right cloth strips strictly uncrossed without forcing a wide outward V. */
function separateStraps(left: Node[], right: Node[]) {
  for (let i = 1; i < SEGMENTS; i++) {
    const t = i / SEGMENTS;
    // Taper minimum horizontal gap near the crimp cap where both ends enter the metal housing.
    const minSep = STRAP_GAP * 2 + (MIN_STRAP_SEP - STRAP_GAP * 2) * (1 - t * t);
    const l = left[i];
    const r = right[i];
    const gap = r.x - l.x;
    if (gap < minSep) {
      const push = (minSep - gap) * 0.5;
      l.x -= push;
      r.x += push;
    }
  }
}

const REST_ENDS = capEndpoints(0, 0);
const REST_ROPE_LEN = Math.hypot(
  REST_ENDS.endL.x - REST_ENDS.anchorL.x,
  REST_ENDS.endL.y - REST_ENDS.anchorL.y,
);
const REST_SEG_LEN = REST_ROPE_LEN / SEGMENTS;
const REST_CHAIN_L = makeChain(REST_ENDS.anchorL, REST_ENDS.endL);
const REST_CHAIN_R = makeChain(REST_ENDS.anchorR, REST_ENDS.endR);
const REST_LEFT_D = smoothPath(REST_CHAIN_L, false);
const REST_RIGHT_D = smoothPath(REST_CHAIN_R, true);
const REST_HARDWARE = `translate(0 ${RING_Y})`;

export function IdCard() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const shadowPlaneNearRef = useRef<HTMLDivElement>(null);
  const shadowPlaneFarRef = useRef<HTMLDivElement>(null);
  const shadowNearRef = useRef<HTMLDivElement>(null);
  const shadowFarRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const strapLeftRef = useRef<SVGPathElement>(null);
  const strapRightRef = useRef<SVGPathElement>(null);
  const strapShadowGroupRef = useRef<SVGGElement>(null);
  const shadowStrapLeftRef = useRef<SVGPathElement>(null);
  const shadowStrapRightRef = useRef<SVGPathElement>(null);
  const shadowStrapLeftCoreRef = useRef<SVGPathElement>(null);
  const shadowStrapRightCoreRef = useRef<SVGPathElement>(null);
  const strapGroupLRef = useRef<SVGGElement>(null);
  const strapGroupRRef = useRef<SVGGElement>(null);
  const capRef = useRef<SVGGElement>(null);
  const ringRef = useRef<SVGGElement>(null);
  const clipRef = useRef<SVGGElement>(null);
  const capShadowRef = useRef<SVGGElement>(null);
  const ringShadowRef = useRef<SVGGElement>(null);
  const tabShadowRef = useRef<SVGGElement>(null);
  const hwShadowGroupRef = useRef<SVGGElement>(null);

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
    const shadowPlaneNear = shadowPlaneNearRef.current;
    const shadowPlaneFar = shadowPlaneFarRef.current;
    const shadowNear = shadowNearRef.current;
    const shadowFar = shadowFarRef.current;
    const card = nodes.card as HTMLDivElement;
    const strapLeft = nodes.strapLeft as SVGPathElement;
    const strapRight = nodes.strapRight as SVGPathElement;
    const strapShadowGroup = strapShadowGroupRef.current;
    const shadowStrapLeft = shadowStrapLeftRef.current;
    const shadowStrapRight = shadowStrapRightRef.current;
    const shadowStrapLeftCore = shadowStrapLeftCoreRef.current;
    const shadowStrapRightCore = shadowStrapRightCoreRef.current;
    const strapGroupL = strapGroupLRef.current;
    const strapGroupR = strapGroupRRef.current;
    const cap = nodes.cap as SVGGElement;
    const ring = nodes.ring as SVGGElement;
    const clip = nodes.clip as SVGGElement;
    const capShadow = capShadowRef.current;
    const ringShadow = ringShadowRef.current;
    const tabShadow = tabShadowRef.current;
    const hwShadowGroup = hwShadowGroupRef.current;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      card.style.cursor = "default";
      card.style.touchAction = "auto";
      return;
    }

    let width = container.clientWidth;
    let cardH = width * CARD_RATIO;
    let rodLen = CLIP_DROP + cardH / 2;

    const sim = { rx: 0, ry: 0, rvx: 0, rvy: 0, phi: 0, omega: 0 };
    const initEnds = capEndpoints(0, 0);
    const chainL = makeChain(initEnds.anchorL, initEnds.endL);
    const chainR = makeChain(initEnds.anchorR, initEnds.endR);
    let ratioL = 1;
    let ratioR = 1;
    let capAngle = 0;

    let press: {
      id: number;
      pointerType: string;
      startX: number;
      startY: number;
      u: number;
      v: number;
      startRx: number;
      startRy: number;
      active: boolean;
    } | null = null;

    let drag: {
      id: number;
      u: number;
      v: number;
      startX: number;
      startY: number;
      startRx: number;
      startRy: number;
      targetRx: number;
      targetRy: number;
      targetPhi: number;
      vx: number;
      vy: number;
      lastT: number;
      samples: Array<{ x: number; y: number; t: number }>;
    } | null = null;

    const hover = { active: false, hx: 50, hy: 50 };
    const view = { tiltX: 0, tiltY: 0, lift: 0, z: 0 };

    let raf = 0;
    let last = 0;
    let acc = 0;
    let calmFrames = 0;

    function cardCoords(point: Vec) {
      const px = sim.rx;
      const py = RING_Y + sim.ry;
      const nx = -Math.sin(sim.phi);
      const ny = Math.cos(sim.phi);
      const tx = ny;
      const ty = -nx;
      const dx = point.x - px;
      const dy = point.y - py;
      return { u: dx * tx + dy * ty, v: dx * nx + dy * ny };
    }

    function toLocal(event: PointerEvent) {
      const rect = container.getBoundingClientRect();
      return { x: event.clientX - (rect.left + rect.width / 2), y: event.clientY - rect.top };
    }

    function trackHover(point: Vec) {
      const { u, v } = cardCoords(point);
      hover.hx = clamp(50 + (u / width) * 100, 0, 100);
      hover.hy = clamp(((v - CLIP_DROP) / cardH) * 100, 0, 100);
    }

    function computeDragTarget(rawDx: number, rawDy: number, startRx: number, startRy: number, u: number) {
      const limitX = Math.max(width * 0.62, 210);
      const limitDown = 290;
      const limitUp = 135;

      const totalX = startRx + rawDx;
      const totalY = startRy + rawDy;

      const effX = elastic(totalX, limitX);
      const effY = totalY >= 0 ? elastic(totalY, limitDown) : elastic(totalY, limitUp);

      const leverFactor = clamp(u / Math.max(width * 0.5, 1), -1, 1);
      const phiFromPull = clamp(-effX * 0.0022, -0.42, 0.42);
      const phiFromLever = clamp(-leverFactor * Math.max(0, effY) * 0.0014, -0.28, 0.28);

      return {
        targetRx: effX,
        targetRy: effY,
        targetPhi: clamp(phiFromPull + phiFromLever, -MAX_SWING, MAX_SWING),
      };
    }

    function recordSample(d: NonNullable<typeof drag>, point: Vec, now: number) {
      d.samples.push({ x: point.x, y: point.y, t: now });
      while (d.samples.length > 2 && now - d.samples[0].t > 85) {
        d.samples.shift();
      }
      if (d.samples.length >= 2) {
        const first = d.samples[0];
        const latest = d.samples[d.samples.length - 1];
        const dt = (latest.t - first.t) / 1000;
        if (dt > 0.004) {
          d.vx = clamp((latest.x - first.x) / dt, -2400, 2400);
          d.vy = clamp((latest.y - first.y) / dt, -2400, 2400);
        }
      }
      d.lastT = now;
    }

    function step() {
      const h2 = STEP * STEP;
      if (drag) {
        const follow = 0.34;
        const maxStep = 14;
        const prevRx = sim.rx;
        const prevRy = sim.ry;
        const prevPhi = sim.phi;

        // Limit extreme single-frame pointer leaps so the woven straps never whip-snap.
        sim.rx += clamp((drag.targetRx - sim.rx) * follow, -maxStep, maxStep);
        sim.ry += clamp((drag.targetRy - sim.ry) * follow, -maxStep, maxStep);

        const velTilt = clamp(-drag.vx * 0.00018, -0.26, 0.26);
        const desiredPhi = clamp(drag.targetPhi + velTilt, -MAX_SWING, MAX_SWING);
        sim.phi += clamp((desiredPhi - sim.phi) * 0.2, -0.04, 0.04);

        sim.rvx = (sim.rx - prevRx) / STEP;
        sim.rvy = (sim.ry - prevRy) / STEP;
        sim.omega = (sim.phi - prevPhi) / STEP;
      } else {
        // Free pendulum-weighted return motion.
        const disp2 = sim.rx * sim.rx + sim.ry * sim.ry;
        const harden = 1 + RUBBER_HARDEN * disp2;

        const ax = -K_X * harden * sim.rx - C_X * sim.rvx;
        const ay = -K_Y * harden * sim.ry - C_Y * sim.rvy;

        sim.rvx += ax * STEP;
        sim.rvy += ay * STEP;
        sim.rx += sim.rvx * STEP;
        sim.ry += sim.rvy * STEP;

        if (sim.ry < MIN_RY) {
          sim.ry = MIN_RY;
          if (sim.rvy < 0) sim.rvy *= -0.25;
        }

        const alpha =
          -(GRAVITY / Math.max(rodLen, 80)) * Math.sin(sim.phi) -
          (ax / Math.max(rodLen, 80)) * Math.cos(sim.phi) * 0.58 -
          C_PHI * sim.omega;

        sim.omega += alpha * STEP;
        sim.phi += sim.omega * STEP;
        if (Math.abs(sim.phi) > MAX_SWING) {
          sim.phi = Math.sign(sim.phi) * MAX_SWING;
          sim.omega *= -0.35;
        }
      }

      // Align crimp cap smoothly with the upper incoming cloth direction, rate-limited so it never flips.
      const prevMidX = (chainL[SEGMENTS - 3].x + chainR[SEGMENTS - 3].x) * 0.5;
      const prevMidY = (chainL[SEGMENTS - 3].y + chainR[SEGMENTS - 3].y) * 0.5;
      const pivotX = sim.rx;
      const pivotY = RING_Y + sim.ry;
      const tx = prevMidX - pivotX;
      const ty = prevMidY - pivotY;
      const fallbackAngle = capEndpoints(sim.rx, sim.ry).capAngle;
      // Guard atan2 against the ±180° flip if cloth briefly dips near pivotY during a hard whip.
      const rawTangent = ty < -8 ? Math.atan2(tx, -ty) : fallbackAngle;
      const desiredCap = clamp(rawTangent * 0.72 + fallbackAngle * 0.28, -0.95, 0.95);
      capAngle += clamp((desiredCap - capAngle) * 0.14, -0.022, 0.022);

      const ends = capEndpoints(sim.rx, sim.ry, capAngle);
      ratioL = stepStrapChain(chainL, ends.anchorL, ends.endL, h2);
      ratioR = stepStrapChain(chainR, ends.anchorR, ends.endR, h2);
      separateStraps(chainL, chainR);
    }

    function updateView(dt: number) {
      const phiDeg = (sim.phi * 180) / Math.PI;
      const hoverOn = hover.active && !drag;
      const dragVelX = drag ? clamp(drag.vx / 170, -14, 14) : clamp(sim.rvx / 170, -13, 13);
      const dragVelY = drag ? clamp(drag.vy / 220, -10, 10) : clamp(sim.rvy / 210, -10, 10);

      // Physical 3D torque from grip corner, pendulum inertia, and vertical pull tension.
      let targetTiltX: number;
      let targetTiltY: number;
      if (hoverOn) {
        targetTiltX = (0.5 - hover.hy / 100) * 18;
        targetTiltY = (hover.hx / 100 - 0.5) * 22;
      } else if (drag) {
        const gripU = clamp(drag.u / Math.max(width * 0.5, 1), -1, 1);
        const gripV = clamp((drag.v - CLIP_DROP) / Math.max(cardH, 1), 0, 1);
        const pullMag = clamp(Math.hypot(sim.rx, Math.max(0, sim.ry)) / 220, 0, 1);
        // Pulling a lower corner lifts that corner toward the viewer in 3D space.
        targetTiltX = clamp((gripV - 0.35) * 18 * pullMag + dragVelY * 0.68 - sim.ry * 0.028, -17, 17);
        targetTiltY = clamp(gripU * 19 * (0.45 + pullMag * 0.55) + dragVelX * 0.72 + sim.omega * 2.2, -21, 21);
      } else {
        targetTiltX = clamp(-sim.ry * 0.045 + dragVelY * 0.75 + Math.abs(sim.omega) * 1.4, -15, 15);
        targetTiltY = clamp(sim.omega * 3.1 + dragVelX * 0.85, -19, 19);
      }

      const speedBoost = clamp(Math.hypot(sim.rvx, sim.rvy) / 900 + Math.abs(sim.omega) / 6, 0, 0.75);
      const tiltMag = clamp((Math.abs(targetTiltX) + Math.abs(targetTiltY)) / 32, 0, 1);
      const targetLift = clamp((drag ? 0.85 : hoverOn ? 0.45 : 0) + speedBoost * 0.45 + tiltMag * 0.28, 0, 1.25);
      // Forward elevation along Z lifts the hanging card away from the backdrop smoothly.
      const targetZ = clamp(targetLift * 20, 0, 26);

      const a = 1 - Math.exp(-dt * (drag ? 16 : 9.5));
      let settled = true;
      for (const [k, t] of [
        ["tiltX", targetTiltX],
        ["tiltY", targetTiltY],
        ["lift", targetLift],
        ["z", targetZ],
      ] as const) {
        view[k] += (t - view[k]) * a;
        if (Math.abs(t - view[k]) > 0.015) settled = false;
        else view[k] = t;
      }
      return { phiDeg, settled };
    }

    function applyStrapWidths(wL: number, wR: number, elev: number) {
      const penumbraExtra = 2.6 + elev * 7.5;
      const coreExtra = 0.6 + elev * 2.2;
      if (shadowStrapLeft) shadowStrapLeft.setAttribute("stroke-width", (wL + penumbraExtra).toFixed(2));
      if (shadowStrapRight) shadowStrapRight.setAttribute("stroke-width", (wR + penumbraExtra).toFixed(2));
      if (shadowStrapLeftCore) shadowStrapLeftCore.setAttribute("stroke-width", (wL + coreExtra).toFixed(2));
      if (shadowStrapRightCore) shadowStrapRightCore.setAttribute("stroke-width", (wR + coreExtra).toFixed(2));
      const setGroup = (g: SVGGElement | null, w: number) => {
        if (!g) return;
        const uses = g.querySelectorAll("use");
        if (uses[0]) uses[0].setAttribute("stroke-width", w.toFixed(2));
        if (uses[1]) uses[1].setAttribute("stroke-width", Math.max(w - 1.8, 5).toFixed(2));
        if (uses[2]) uses[2].setAttribute("stroke-width", Math.max(w - 3.4, 3.5).toFixed(2));
        if (uses[3]) uses[3].setAttribute("stroke-width", Math.max(w - 3.4, 3.5).toFixed(2));
      };
      setGroup(strapGroupL, wL);
      setGroup(strapGroupR, wR);
    }

    function strapMotionEnergy() {
      let sum = 0;
      for (let i = 1; i < SEGMENTS; i++) {
        sum +=
          Math.abs(chainL[i].x - chainL[i].px) +
          Math.abs(chainL[i].y - chainL[i].py) +
          Math.abs(chainR[i].x - chainR[i].px) +
          Math.abs(chainR[i].y - chainR[i].py);
      }
      return sum;
    }

    function render(phiDeg: number) {
      const px = sim.rx;
      const py = RING_Y + sim.ry;
      rig.style.transform = `translate3d(${px.toFixed(2)}px, ${sim.ry.toFixed(2)}px, 0) rotate(${phiDeg.toFixed(3)}deg)`;

      const ends = capEndpoints(px, sim.ry, capAngle);
      const dL = smoothPath(chainL, false);
      const dR = smoothPath(chainR, true);
      strapLeft.setAttribute("d", dL);
      strapRight.setAttribute("d", dR);
      if (shadowStrapLeft) shadowStrapLeft.setAttribute("d", dL);
      if (shadowStrapRight) shadowStrapRight.setAttribute("d", dR);
      if (shadowStrapLeftCore) shadowStrapLeftCore.setAttribute("d", dL);
      if (shadowStrapRightCore) shadowStrapRightCore.setAttribute("d", dR);

      // Unified elevation (0 = calm hanging close to wall, 1+ = lifted & angled forward).
      const elev = clamp(view.z / 24, 0, 1.1);

      // Keep woven lanyard strap width realistic and consistent (minimal taper only at extreme pull).
      const wL = clamp(STRAP_BASE_W - Math.max(0, ratioL - 1) * 1.1, 10.6, STRAP_BASE_W);
      const wR = clamp(STRAP_BASE_W - Math.max(0, ratioR - 1) * 1.1, 10.6, STRAP_BASE_W);
      applyStrapWidths(wL, wR, elev);

      const at = `translate(${px.toFixed(2)} ${py.toFixed(2)})`;
      const capTransform = `${at} rotate(${ends.capDeg.toFixed(2)})`;
      const clipTransform = `${at} rotate(${phiDeg.toFixed(3)})`;
      cap.setAttribute("transform", capTransform);
      ring.setAttribute("transform", at);
      clip.setAttribute("transform", clipTransform);

      const zCard = view.z;
      const scale = 1 + elev * 0.018;
      card.style.transform = `translate3d(0, 0, ${zCard.toFixed(2)}px) rotateX(${view.tiltX.toFixed(2)}deg) rotateY(${view.tiltY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

      // Physical surface normal in world space (pitch, yaw, and pendulum roll).
      const yaw = (view.tiltY * Math.PI) / 180;
      const pitch = (view.tiltX * Math.PI) / 180;
      const nx = Math.sin(yaw);
      const ny = -Math.sin(pitch) * Math.cos(yaw);
      const nz = Math.cos(pitch) * Math.cos(yaw);

      // Specular reflection relative to the fixed upper-left studio light + viewer eye vector.
      const eyeX = hover.active && !drag ? (hover.hx - 50) / 160 : 0;
      const eyeY = hover.active && !drag ? (hover.hy - 50) / 160 : 0;
      const ndotl = clamp(nx * LIGHT_X + ny * LIGHT_Y + nz * LIGHT_Z, 0, 1);

      // Smooth reflected half-vector shifts the sheen naturally across the plastic laminate.
      const hx = clamp(32 - (nx + eyeX * 0.45) * 145 - Math.sin(sim.phi) * 32, 4, 96);
      const hy = clamp(24 + (ny - eyeY * 0.35) * 130 - clamp(sim.ry * 0.07, -14, 14), 4, 92);
      const gx = clamp(28 - (nx + eyeX * 0.35) * 155 - Math.sin(sim.phi) * 52 + ny * 32, -26, 118);
      const specAng = clamp(122 - phiDeg * 0.55 + view.tiltY * 0.9 - view.tiltX * 0.45, 92, 152);
      const tiltEnergy = clamp(
        (Math.abs(view.tiltX) + Math.abs(view.tiltY)) / 28 + Math.abs(phiDeg) / 50 + elev * 0.25,
        0,
        1,
      );
      const bandW = clamp(21 + tiltEnergy * 10, 20, 32);

      // Calm resting reflection; builds cleanly when angled into the light without washing out photo/text.
      const sheenAlpha = clamp(0.11 + tiltEnergy * 0.20 + (ndotl - 0.8) * 0.24, 0.08, 0.34);
      const glossAlpha = clamp(0.14 + tiltEnergy * 0.28 + Math.max(0, ndotl - 0.72) * 0.32, 0.11, 0.46);
      const holoAlpha = clamp(0.025 + tiltEnergy * 0.22, 0.02, 0.24);
      const rimAlpha = clamp(0.14 + tiltEnergy * 0.26, 0.12, 0.38);
      const rimAng = clamp(126 + Math.atan2(ny - LIGHT_Y, nx - LIGHT_X) * 18 - phiDeg * 0.4, 95, 165);

      card.style.setProperty("--idc-hx", hx.toFixed(2));
      card.style.setProperty("--idc-hy", hy.toFixed(2));
      card.style.setProperty("--idc-gx", gx.toFixed(2));
      card.style.setProperty("--idc-ang", `${specAng.toFixed(1)}deg`);
      card.style.setProperty("--idc-band-w", bandW.toFixed(1));
      card.style.setProperty("--idc-sheen-a", sheenAlpha.toFixed(3));
      card.style.setProperty("--idc-gloss-a", glossAlpha.toFixed(3));
      card.style.setProperty("--idc-holo-a", holoAlpha.toFixed(3));
      card.style.setProperty("--idc-rim-a", rimAlpha.toFixed(3));
      card.style.setProperty("--idc-rim-ang", `${rimAng.toFixed(1)}deg`);

      // Unified dynamic cast shadows on the wall plane (behind card & straps, zero contact detachment).
      const cardHeightEff = 14 + zCard * 1.3;
      const sxNear = cardHeightEff * SHADOW_DIR_X * 0.42 - nx * 7;
      const syNear = cardHeightEff * SHADOW_DIR_Y * 0.42 + ny * 5;
      const sxFar = cardHeightEff * SHADOW_DIR_X * 1.05 - nx * 18;
      const syFar = cardHeightEff * SHADOW_DIR_Y * 1.05 + ny * 12;
      // Match perspective tilt onto the wall shadow so the lifted corner spreads & softens naturally.
      const sTiltX = (view.tiltX * 0.5).toFixed(2);
      const sTiltY = (view.tiltY * 0.5).toFixed(2);

      if (shadowPlaneNear) {
        shadowPlaneNear.style.transform = `translate3d(${(px + sxNear).toFixed(2)}px, ${(sim.ry + syNear).toFixed(2)}px, 0) rotate(${phiDeg.toFixed(3)}deg)`;
      }
      if (shadowNear) {
        shadowNear.style.transform = `perspective(920px) rotateX(${sTiltX}deg) rotateY(${sTiltY}deg) scale(${(0.985 + elev * 0.015).toFixed(4)})`;
        shadowNear.style.opacity = clamp(0.86 - elev * 0.54, 0.24, 0.88).toFixed(3);
      }
      if (shadowPlaneFar) {
        shadowPlaneFar.style.transform = `translate3d(${(px + sxFar).toFixed(2)}px, ${(sim.ry + syFar).toFixed(2)}px, 0) rotate(${phiDeg.toFixed(3)}deg)`;
      }
      if (shadowFar) {
        shadowFar.style.transform = `perspective(920px) rotateX(${sTiltX}deg) rotateY(${sTiltY}deg) scale(${(1 + elev * 0.085).toFixed(4)})`;
        shadowFar.style.opacity = clamp(0.32 + elev * 0.46, 0.28, 0.78).toFixed(3);
      }

      // Straps and upper hardware (cap, ring, tab) live away from the wall -> cast soft wall shadows behind card.
      // The metal clamp attached directly to the PVC card casts NO floating shadow onto the card face.
      const strapPullSep = clamp(1 + Math.max(0, (ratioL + ratioR) * 0.5 - 1) * 0.45, 1, 1.45);
      const strapDist = (6.5 + elev * 10.5) * strapPullSep;
      const stx = strapDist * SHADOW_DIR_X;
      const sty = strapDist * SHADOW_DIR_Y;
      if (strapShadowGroup) {
        strapShadowGroup.setAttribute("transform", `translate(${stx.toFixed(2)} ${sty.toFixed(2)})`);
        strapShadowGroup.style.opacity = clamp(0.92 - elev * 0.36, 0.42, 0.94).toFixed(3);
      }
      const hwDist = 7 + elev * 11;
      const hwx = hwDist * SHADOW_DIR_X;
      const hwy = hwDist * SHADOW_DIR_Y;
      if (hwShadowGroup) {
        hwShadowGroup.setAttribute("transform", `translate(${hwx.toFixed(2)} ${hwy.toFixed(2)})`);
        hwShadowGroup.style.opacity = clamp(0.88 - elev * 0.36, 0.40, 0.92).toFixed(3);
      }
      if (capShadow) capShadow.setAttribute("transform", capTransform);
      if (ringShadow) ringShadow.setAttribute("transform", at);
      if (tabShadow) tabShadow.setAttribute("transform", clipTransform);
    }

    function settleToIdle() {
      // Zero velocities only — keep exact final coordinates so sleep has literally 0px jump.
      sim.rvx = 0;
      sim.rvy = 0;
      sim.omega = 0;
      for (let i = 0; i <= SEGMENTS; i++) {
        chainL[i].px = chainL[i].x;
        chainL[i].py = chainL[i].y;
        chainR[i].px = chainR[i].x;
        chainR[i].py = chainR[i].y;
      }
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
      // Sleep only when every motion component has naturally decayed to imperceptible rest.
      const isCalm =
        !drag &&
        settled &&
        Math.abs(sim.rx) < 0.06 &&
        Math.abs(sim.ry) < 0.06 &&
        Math.abs(sim.rvx) < 0.8 &&
        Math.abs(sim.rvy) < 0.8 &&
        Math.abs(sim.phi) < 0.001 &&
        Math.abs(sim.omega) < 0.01 &&
        strapMotionEnergy() < 0.08;

      calmFrames = isCalm ? calmFrames + 1 : 0;
      if (calmFrames > 24) {
        calmFrames = 0;
        settleToIdle();
        render(phiDeg);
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
        startRx: sim.rx,
        startRy: sim.ry,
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

        press.active = true;
        const next = computeDragTarget(dx0, dy0, press.startRx, press.startRy, press.u);
        drag = {
          id: event.pointerId,
          u: press.u,
          v: press.v,
          startX: press.startX,
          startY: press.startY,
          startRx: press.startRx,
          startRy: press.startRy,
          targetRx: next.targetRx,
          targetRy: next.targetRy,
          targetPhi: next.targetPhi,
          vx: 0,
          vy: 0,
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
        const dx = point.x - drag.startX;
        const dy = point.y - drag.startY;
        const next = computeDragTarget(dx, dy, drag.startRx, drag.startRy, drag.u);
        drag.targetRx = next.targetRx;
        drag.targetRy = next.targetRy;
        drag.targetPhi = next.targetPhi;
        recordSample(drag, point, now);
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
      const momentumScale = staleMs > 90 ? 0 : clamp(1 - staleMs / 90, 0, 1);
      const releaseVx = released.vx * momentumScale;
      const releaseVy = released.vy * momentumScale;

      if (Math.hypot(releaseVx, releaseVy) > 50) {
        sim.rvx = clamp(releaseVx * 0.72, -1050, 1050);
        sim.rvy = clamp(releaseVy * 0.56, -850, 850);
        const lever = clamp(released.u / Math.max(width * 0.5, 1), -1, 1);
        sim.omega += clamp(
          (-releaseVx / Math.max(rodLen, 80)) * 0.68 - lever * (releaseVy / 520),
          -8,
          8,
        );
      } else {
        sim.rvx = 0;
        sim.rvy = 0;
        sim.omega = 0;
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
      if (!raf) render((sim.phi * 180) / Math.PI);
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

    // Subtle arrival swing as if the card was just hung.
    sim.phi = -0.055;
    sim.omega = 0.25;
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

      {/* Wall-plane dynamic cast shadows behind card & straps (zero blur repaint) */}
      <div
        ref={shadowPlaneFarRef}
        aria-hidden="true"
        style={{ top: CARD_TOP, transformOrigin: `50% -${CLIP_DROP}px` }}
        className="idc-shadow-plane-far pointer-events-none absolute right-0 left-0 z-0 aspect-[1280/816] will-change-transform"
      >
        <div
          ref={shadowFarRef}
          style={{ ...CARD_RADIUS_STYLE, transformOrigin: "50% 0%" }}
          className="idc-shadow-far h-full w-full will-change-transform"
        />
      </div>
      <div
        ref={shadowPlaneNearRef}
        aria-hidden="true"
        style={{ top: CARD_TOP, transformOrigin: `50% -${CLIP_DROP}px` }}
        className="idc-shadow-plane-near pointer-events-none absolute right-0 left-0 z-0 aspect-[1280/816] will-change-transform"
      >
        <div
          ref={shadowNearRef}
          style={{ ...CARD_RADIUS_STYLE, transformOrigin: "50% 0%" }}
          className="idc-shadow-near h-full w-full will-change-transform"
        />
      </div>

      {/* Wall-plane SVG shadow layer (behind card & straps, so upper hardware NEVER casts floating shadow onto the card face) */}
      <svg
        aria-hidden="true"
        width="1"
        height="1"
        className="pointer-events-none absolute top-0 left-1/2 z-0 overflow-visible"
      >
        <g ref={strapShadowGroupRef} fill="none" strokeLinecap="round" transform="translate(2.5 3.8)">
          {/* Soft wide outer penumbra */}
          <path ref={shadowStrapLeftRef} d={REST_LEFT_D} stroke="var(--lt-strap-shadow)" strokeWidth={STRAP_BASE_W + 2.6} />
          <path ref={shadowStrapRightRef} d={REST_RIGHT_D} stroke="var(--lt-strap-shadow)" strokeWidth={STRAP_BASE_W + 2.6} />
          {/* Slightly tighter core */}
          <path ref={shadowStrapLeftCoreRef} d={REST_LEFT_D} stroke="var(--lt-strap-shadow-core)" strokeWidth={STRAP_BASE_W + 0.6} />
          <path ref={shadowStrapRightCoreRef} d={REST_RIGHT_D} stroke="var(--lt-strap-shadow-core)" strokeWidth={STRAP_BASE_W + 0.6} />
        </g>

        <g ref={hwShadowGroupRef} fill="var(--lt-clip-shadow)" transform="translate(2.7 4.1)">
          {/* Upper clip tab only (above card top edge) — the clamp attached to the card stays strictly in contact */}
          <g ref={tabShadowRef} transform={REST_HARDWARE}>
            <rect x={-5.8} y={-1.8} width={11.6} height={CLIP_DROP - 2.5} rx={3} />
          </g>
          <g ref={ringShadowRef} transform={REST_HARDWARE} fill="none">
            <circle r={4.6} stroke="var(--lt-clip-shadow)" strokeWidth={4.2} />
          </g>
          <g ref={capShadowRef} transform={REST_HARDWARE}>
            <rect x={-4} y={-9.5} width={8} height={7} rx={2} />
            <rect x={-13} y={-24} width={26} height={17} rx={4} />
          </g>
        </g>
      </svg>

      <div
        ref={rigRef}
        className="pointer-events-none relative z-10 w-full will-change-transform"
        style={{ transformOrigin: `50% -${CLIP_DROP}px` }}
      >
        <div style={{ perspective: 920 }}>
          <div
            ref={cardRef}
            style={{ ...CARD_RADIUS_STYLE, transformOrigin: "50% 0%" }}
            className="idc-card pointer-events-auto relative aspect-[1280/816] w-full cursor-grab touch-none will-change-transform"
          >
            {/* Layered PVC thickness edges visible when card tilts or swings in 3D */}
            <div aria-hidden="true" className="idc-edge idc-edge-3" />
            <div aria-hidden="true" className="idc-edge idc-edge-2" />
            <div aria-hidden="true" className="idc-edge idc-edge-1" />
            <div
              style={{ ...CARD_RADIUS_STYLE, transform: "translateZ(0px)" }}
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
                className="pointer-events-none block h-full w-full object-cover select-none [-webkit-touch-callout:none]"
              />
              <div aria-hidden="true" className="idc-laminate pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="idc-holo pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="idc-gloss pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="idc-rim pointer-events-none absolute inset-0" />
              <div
                aria-hidden="true"
                style={CARD_RADIUS_STYLE}
                className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.34),inset_0_0_0_1px_rgba(255,255,255,0.12),inset_0_-1px_0_rgba(0,0,0,0.22)]"
              />
            </div>
          </div>
        </div>
      </div>

      <svg
        aria-hidden="true"
        width="1"
        height="1"
        className="pointer-events-none absolute top-0 left-1/2 z-20 overflow-visible"
      >
        <defs>
          <path id="idc-strap-l" ref={strapLeftRef} d={REST_LEFT_D} />
          <path id="idc-strap-r" ref={strapRightRef} d={REST_RIGHT_D} />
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
          {/* Flush ambient-occlusion contact crease right where the metal clamp presses onto the card */}
          <linearGradient id="idc-clamp-ao" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgba(0,0,0,0.34)" />
            <stop offset="0.45" stopColor="rgba(0,0,0,0.12)" />
            <stop offset="1" stopColor="rgba(0,0,0,0)" />
          </linearGradient>
        </defs>

        {(["l", "r"] as const).map((side) => (
          <g key={side} ref={side === "l" ? strapGroupLRef : strapGroupRRef} fill="none">
            <use href={`#idc-strap-${side}`} stroke="#191b22" strokeWidth={STRAP_BASE_W} />
            {/* Edge stitching: dashed stroke partly covered by the inner body */}
            <use
              href={`#idc-strap-${side}`}
              stroke="rgba(255,255,255,0.34)"
              strokeWidth={STRAP_BASE_W - 1.8}
              strokeDasharray="2.4 1.6"
            />
            <use href={`#idc-strap-${side}`} stroke="#191b22" strokeWidth={STRAP_BASE_W - 3.4} />
            {/* Woven ribs across the strap, following its curve */}
            <use
              href={`#idc-strap-${side}`}
              stroke="rgba(255,255,255,0.07)"
              strokeWidth={STRAP_BASE_W - 3.4}
              strokeDasharray="1 1.4"
            />
            <text
              fill="rgba(255,255,255,0.5)"
              fontSize={5.6}
              fontWeight={700}
              letterSpacing={1.2}
              dominantBaseline="central"
            >
              <textPath href={`#idc-strap-${side}`} startOffset={side === "l" ? 8 : 4}>
                {STRAP_TEXT}
              </textPath>
            </text>
          </g>
        ))}

        {/* Clip: tab through the ring and clamp gripping the card's top edge (flush contact AO only) */}
        <g ref={clipRef} transform={REST_HARDWARE}>
          {/* Razor-thin AO contact crease directly beneath the clamp edge where it grips the PVC */}
          <rect x={-16.5} y={CLIP_DROP + 8.4} width={33} height={3.2} rx={1.5} fill="url(#idc-clamp-ao)" />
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
