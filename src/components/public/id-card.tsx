"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/*
 * Elastic hanging ID card with a two-strap woven lanyard.
 *
 * Physics: coupled 2D nonlinear rubber-band spring (ring x/y) + physical pendulum
 * (card angle phi driven by gravity and horizontal ring acceleration).
 * - Inside drag: the pinched point follows the finger/cursor directly with
 *   progressive elastic resistance (Math.tanh), so you can pull far in any
 *   direction and hold it stretched with real tension.
 * - On release: strong elastic snap-back + momentum from the last 85ms of pointer
 *   velocity shoots the card rapidly home, overshoots, swings with diminishing
 *   inertia, and sleeps completely once settled (0 idle CPU writes).
 *
 * Rendering: one requestAnimationFrame loop updates the SVG straps, crimp cap,
 * swivel ring, clip, and card transform in the same frame so hardware never drifts.
 */

type Vec = { x: number; y: number };

/** Header-local coordinates: origin at the header's top centre, y grows down. */
const RING_Y = 92;
const CLIP_DROP = 22;
const CARD_TOP = RING_Y + CLIP_DROP;
const ANCHOR_X = 60;
const ANCHOR_Y = -110;
const REST_ROPE_LEN = Math.hypot(ANCHOR_X, RING_Y - ANCHOR_Y);

const STRAP_BASE_W = 12;
const CAP_DEPTH = 13;
const STRAP_GAP = 4.5;
const CARD_RATIO = 816 / 1280;

const STEP = 1 / 120;
const GRAVITY = 2600;

/** Nonlinear elastic rubber spring constants (brisk snap-back, natural diminishing sway). */
const K_X = 135;
const C_X = 6.5;
const K_Y = 175;
const C_Y = 10.6;
const RUBBER_HARDEN = 0.000006; // subtle extra snap-back acceleration on far pulls
const C_PHI = 4.4;
const MAX_SWING = (54 * Math.PI) / 180;
const MIN_RY = -84; // keeps ring inside top edge during strong snap-back

const STRAP_TEXT = "FADD GRAPHICS  •  ".repeat(6);
const CARD_RADIUS_STYLE = { borderRadius: "4.84% / 7.6%" } as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Progressive elastic curve: nearly 1:1 near origin, increasing rubber tension far out. */
function elastic(value: number, softLimit: number) {
  return softLimit * Math.tanh(value / softLimit);
}

/** Build one flexible woven strap curve from top anchor to crimp cap base. */
function strapCurve(
  anchor: Vec,
  end: Vec,
  side: -1 | 1,
  whipX: number,
): { d: string; ratio: number } {
  const dx = end.x - anchor.x;
  const dy = end.y - anchor.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ratio = dist / REST_ROPE_LEN;

  // Slack outward bow when compressed; straightens tightly when stretched past rest.
  const slackBow = ratio < 1 ? Math.sqrt(1 - ratio * ratio) * 72 : 0;
  // Subtle lateral whip curve during fast snap-back or swing.
  const whipBow = clamp(-whipX * 0.022, -16, 16);

  const nx = -dy / dist;
  const ny = dx / dist;
  const midX = (anchor.x + end.x) / 2;
  const midY = (anchor.y + end.y) / 2;

  const ctrl1X = anchor.x + dx * 0.34 + side * nx * slackBow * 0.9 + whipBow * 0.7;
  const ctrl1Y = Math.min(end.y - 6, anchor.y + dy * 0.34 + side * ny * slackBow * 0.5);
  const ctrl2X = midX + dx * 0.16 + side * nx * slackBow * 0.75 + whipBow;
  const ctrl2Y = Math.min(end.y - 4, midY + dy * 0.16 + side * ny * slackBow * 0.45);

  // Right strap runs bottom-up so printed lettering continues naturally around the loop.
  const d =
    side === -1
      ? `M${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)} C${ctrl1X.toFixed(1)} ${ctrl1Y.toFixed(1)} ${ctrl2X.toFixed(1)} ${ctrl2Y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`
      : `M${end.x.toFixed(1)} ${end.y.toFixed(1)} C${ctrl2X.toFixed(1)} ${ctrl2Y.toFixed(1)} ${ctrl1X.toFixed(1)} ${ctrl1Y.toFixed(1)} ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)}`;
  return { d, ratio };
}

function buildStrapGeometry(rx: number, ry: number, whipX: number) {
  const pivotX = rx;
  const pivotY = RING_Y + ry;
  const anchorL: Vec = { x: -ANCHOR_X, y: ANCHOR_Y };
  const anchorR: Vec = { x: ANCHOR_X, y: ANCHOR_Y };

  // Align crimp cap with bisector of both straps.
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

  let bx = vxL + vxR;
  let by = vyL + vyR;
  const bLen = Math.hypot(bx, by);
  if (bLen < 1e-3) {
    bx = 0;
    by = -1;
  } else {
    bx /= bLen;
    by /= bLen;
  }

  const nx = -by;
  const ny = bx;
  const baseX = pivotX + bx * CAP_DEPTH;
  const baseY = pivotY + by * CAP_DEPTH;

  const endL: Vec = { x: baseX - nx * STRAP_GAP, y: baseY - ny * STRAP_GAP };
  const endR: Vec = { x: baseX + nx * STRAP_GAP, y: baseY + ny * STRAP_GAP };

  const left = strapCurve(anchorL, endL, -1, whipX);
  const right = strapCurve(anchorR, endR, 1, whipX);

  return {
    left: left.d,
    right: right.d,
    // Poisson thinning: real elastic straps get visibly slightly thinner when stretched.
    widthL: clamp(STRAP_BASE_W / Math.sqrt(Math.max(left.ratio, 0.72)), 7.8, 12.8),
    widthR: clamp(STRAP_BASE_W / Math.sqrt(Math.max(right.ratio, 0.72)), 7.8, 12.8),
    capDeg: (Math.atan2(bx, -by) * 180) / Math.PI,
  };
}

const REST_GEOMETRY = buildStrapGeometry(0, 0, 0);
const REST_HARDWARE = `translate(0 ${RING_Y})`;

export function IdCard() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const strapLeftRef = useRef<SVGPathElement>(null);
  const strapRightRef = useRef<SVGPathElement>(null);
  const shadowLeftRef = useRef<SVGUseElement>(null);
  const shadowRightRef = useRef<SVGUseElement>(null);
  const strapGroupLRef = useRef<SVGGElement>(null);
  const strapGroupRRef = useRef<SVGGElement>(null);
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
    const shadowLeft = shadowLeftRef.current;
    const shadowRight = shadowRightRef.current;
    const strapGroupL = strapGroupLRef.current;
    const strapGroupR = strapGroupRRef.current;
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

    // Physical state: ring offset (rx, ry), velocity (rvx, rvy), swing angle phi & omega.
    const sim = {
      rx: 0,
      ry: 0,
      rvx: 0,
      rvy: 0,
      phi: 0,
      omega: 0,
    };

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
    const view = { hx: 50, hy: 50, tiltX: 0, tiltY: 0, sheen: 0, lift: 0 };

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
      // Generous stretchy rubber limits so you can pull far in every direction.
      const limitX = Math.max(width * 0.62, 210);
      const limitDown = 290;
      const limitUp = 135;

      const totalX = startRx + rawDx;
      const totalY = startRy + rawDy;

      const effX = elastic(totalX, limitX);
      const effY = totalY >= 0 ? elastic(totalY, limitDown) : elastic(totalY, limitUp);

      // Organic pendulum tilt based on lateral pull and which side/corner was pinched.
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
      if (drag) {
        // High-stiffness tracking while held: stays glued 1:1 under finger with organic tilt.
        const follow = 0.52;
        const prevRx = sim.rx;
        const prevRy = sim.ry;
        const prevPhi = sim.phi;

        sim.rx += (drag.targetRx - sim.rx) * follow;
        sim.ry += (drag.targetRy - sim.ry) * follow;

        const velTilt = clamp(-drag.vx * 0.00018, -0.26, 0.26);
        const desiredPhi = clamp(drag.targetPhi + velTilt, -MAX_SWING, MAX_SWING);
        sim.phi += (desiredPhi - sim.phi) * 0.24;

        sim.rvx = (sim.rx - prevRx) / STEP;
        sim.rvy = (sim.ry - prevRy) / STEP;
        sim.omega = (sim.phi - prevPhi) / STEP;
        return;
      }

      // Free rubber-band snap-back + coupled physical pendulum.
      const disp2 = sim.rx * sim.rx + sim.ry * sim.ry;
      const harden = 1 + RUBBER_HARDEN * disp2;

      const ax = -K_X * harden * sim.rx - C_X * sim.rvx;
      const ay = -K_Y * harden * sim.ry - C_Y * sim.rvy;

      sim.rvx += ax * STEP;
      sim.rvy += ay * STEP;
      sim.rx += sim.rvx * STEP;
      sim.ry += sim.rvy * STEP;

      // Soft top ceiling so a strong snap-back cannot vanish off-screen.
      if (sim.ry < MIN_RY) {
        sim.ry = MIN_RY;
        if (sim.rvy < 0) sim.rvy *= -0.25;
      }

      // Real pendulum coupling: horizontal snap-back acceleration whips the card bottom!
      const alpha =
        -(GRAVITY / Math.max(rodLen, 80)) * Math.sin(sim.phi) -
        (ax / Math.max(rodLen, 80)) * Math.cos(sim.phi) * 0.52 -
        C_PHI * sim.omega;

      sim.omega += alpha * STEP;
      sim.phi += sim.omega * STEP;
      if (Math.abs(sim.phi) > MAX_SWING) {
        sim.phi = Math.sign(sim.phi) * MAX_SWING;
        sim.omega *= -0.35;
      }
    }

    function updateView(dt: number) {
      const phiDeg = (sim.phi * 180) / Math.PI;
      const dragVelX = drag ? clamp(drag.vx / 170, -11, 11) : clamp(sim.rvx / 180, -9, 9);
      const dragVelY = drag ? clamp(drag.vy / 220, -6, 6) : clamp(sim.rvy / 240, -5, 5);
      const hoverOn = hover.active && !drag;
      const targetHx = hoverOn || drag ? hover.hx : 50;
      const targetHy = hoverOn || drag ? hover.hy : 50;
      const motionGlow = Math.min(1, Math.hypot(sim.rvx, sim.rvy) / 900 + Math.abs(sim.omega) * 0.25);

      const targets = {
        hx: targetHx,
        hy: targetHy,
        tiltX:
          (0.5 - targetHy / 100) * (hoverOn ? 15 : 8) -
          clamp(sim.ry * 0.04, -5, 7) +
          dragVelY * 0.6,
        tiltY:
          (targetHx / 100 - 0.5) * (hoverOn ? 19 : 10) +
          clamp(sim.omega * 2.2, -9, 9) +
          dragVelX * 0.7,
        sheen: Math.max(hoverOn ? 1 : 0, drag ? 1 : 0, motionGlow),
        lift: drag ? 1 : hoverOn ? 0.55 : 0,
      };
      const a = 1 - Math.exp(-dt * (drag ? 20 : 12));
      let settled = true;
      for (const key of Object.keys(targets) as (keyof typeof targets)[]) {
        view[key] += (targets[key] - view[key]) * a;
        if (Math.abs(targets[key] - view[key]) > 0.01) settled = false;
        else view[key] = targets[key];
      }
      return { phiDeg, settled };
    }

    function applyStrapWidths(wL: number, wR: number) {
      if (shadowLeft) shadowLeft.setAttribute("stroke-width", (wL + 1.2).toFixed(2));
      if (shadowRight) shadowRight.setAttribute("stroke-width", (wR + 1.2).toFixed(2));
      const setGroup = (g: SVGGElement | null, w: number) => {
        if (!g) return;
        const uses = g.querySelectorAll("use");
        if (uses[0]) uses[0].setAttribute("stroke-width", w.toFixed(2));
        if (uses[1]) uses[1].setAttribute("stroke-width", Math.max(w - 1.8, 4).toFixed(2));
        if (uses[2]) uses[2].setAttribute("stroke-width", Math.max(w - 3.4, 2.5).toFixed(2));
        if (uses[3]) uses[3].setAttribute("stroke-width", Math.max(w - 3.4, 2.5).toFixed(2));
      };
      setGroup(strapGroupL, wL);
      setGroup(strapGroupR, wR);
    }

    function render(phiDeg: number) {
      const px = sim.rx;
      const py = RING_Y + sim.ry;
      rig.style.transform = `translate3d(${px.toFixed(2)}px, ${sim.ry.toFixed(2)}px, 0) rotate(${phiDeg.toFixed(3)}deg)`;

      const g = buildStrapGeometry(px, sim.ry, sim.rvx);
      strapLeft.setAttribute("d", g.left);
      strapRight.setAttribute("d", g.right);
      applyStrapWidths(g.widthL, g.widthR);

      const at = `translate(${px.toFixed(2)} ${py.toFixed(2)})`;
      cap.setAttribute("transform", `${at} rotate(${g.capDeg.toFixed(2)})`);
      ring.setAttribute("transform", at);
      clip.setAttribute("transform", `${at} rotate(${phiDeg.toFixed(3)})`);

      const scale = 1 + view.lift * 0.018;
      card.style.transform = `rotateX(${view.tiltX.toFixed(2)}deg) rotateY(${view.tiltY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      const hx = view.hx + phiDeg * 1.4;
      card.style.setProperty("--idc-hx", hx.toFixed(2));
      card.style.setProperty("--idc-hy", view.hy.toFixed(2));
      card.style.setProperty("--idc-gx", (-65 + view.hx * 1.8 + phiDeg * 2.4).toFixed(2));
      card.style.setProperty("--idc-sheen", view.sheen.toFixed(3));
      card.style.setProperty(
        "--idc-sx",
        ((0.5 - view.hx / 100) * 24 - px * 0.1 - phiDeg * 0.55).toFixed(2),
      );
      card.style.setProperty(
        "--idc-sy",
        (18 + (view.hy / 100) * 10 + Math.max(0, sim.ry) * 0.12).toFixed(2),
      );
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
      const isCalm =
        !drag &&
        settled &&
        Math.abs(sim.rx) < 0.35 &&
        Math.abs(sim.ry) < 0.35 &&
        Math.abs(sim.rvx) < 4 &&
        Math.abs(sim.rvy) < 4 &&
        Math.abs(sim.phi) < 0.005 &&
        Math.abs(sim.omega) < 0.05;

      calmFrames = isCalm ? calmFrames + 1 : 0;
      if (calmFrames > 10) {
        calmFrames = 0;
        sim.rx = 0;
        sim.ry = 0;
        sim.rvx = 0;
        sim.rvy = 0;
        sim.phi = 0;
        sim.omega = 0;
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
      // If user held still before lifting, let pure rubber tension snap it back cleanly.
      const momentumScale = staleMs > 90 ? 0 : clamp(1 - staleMs / 90, 0, 1);
      const releaseVx = released.vx * momentumScale;
      const releaseVy = released.vy * momentumScale;

      if (Math.hypot(releaseVx, releaseVy) > 50) {
        sim.rvx = clamp(releaseVx * 0.72, -1100, 1100);
        sim.rvy = clamp(releaseVy * 0.58, -900, 900);
        const lever = clamp(released.u / Math.max(width * 0.5, 1), -1, 1);
        sim.omega += clamp(
          (-releaseVx / Math.max(rodLen, 80)) * 0.65 - lever * (releaseVy / 520),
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
      if (!raf) render(0);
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
        <g fill="none" stroke="rgba(0,0,0,0.28)" transform="translate(1.5 3)">
          <use ref={shadowLeftRef} href="#idc-strap-l" strokeWidth={STRAP_BASE_W + 1.2} />
          <use ref={shadowRightRef} href="#idc-strap-r" strokeWidth={STRAP_BASE_W + 1.2} />
        </g>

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
