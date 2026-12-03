"use client";

import { useEffect, useRef } from "react";
import { makeGalaxy, project, repel, starCount, type Star } from "@/lib/universe";
import { satellite } from "@/lib/satellite";

const PULSE_MS = 1400;
const LINK_PX = 110;
const NODES = 70;

/**
 * The particle universe behind Home and About: a slowly turning spiral galaxy over a perspective
 * grid. The camera follows the mouse and flies in as the page scrolls; the pointer pushes stars
 * aside and a click sends out a shock ring. Cards with class `holo` tilt toward the mouse.
 * With reduced motion it draws one still frame and nothing moves (styles: globals.css).
 */
export function Universe() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const css = getComputedStyle(canvas);
    // gold, rose, crimson, white: the brand tokens, so the canvas never hardcodes a colour
    const tones = [
      "--color-brand-400",
      "--color-brand-200",
      "--color-brand-600",
      "--color-brand-50",
    ].map((name) => css.getPropertyValue(name).trim());
    const gold = tones[0] ?? "";
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const camera = { yaw: 0, pitch: 0.5, distance: 2.6, fov: 1 };
    const pointer = { x: -1e4, y: -1e4, nx: 0, ny: 0 };
    const pulses: { x: number; y: number; t: number }[] = [];
    let stars: Star[] = [];
    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;
    let tilted: HTMLElement | null = null;
    // one soft glow per tone, drawn once and stamped, instead of a gradient per star per frame
    const sprites = tones.map((tone) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 64;
      const g = sprite.getContext("2d");
      if (g) {
        const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        fill.addColorStop(0, tone);
        fill.addColorStop(1, "transparent");
        g.fillStyle = fill;
        g.fillRect(0, 0, 64, 64);
      }
      return sprite;
    });

    function stamp(tone: number, x: number, y: number, radius: number, alpha: number) {
      const sprite = sprites[tone];
      if (!ctx || !sprite) return;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    }

    function glow(x: number, y: number, radius: number, color: string, alpha: number) {
      if (!ctx) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, "transparent");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    /** A world-space polyline, broken where it passes behind the camera. */
    function path(points: { x: number; y: number; z: number }[], spin: number) {
      if (!ctx) return;
      ctx.beginPath();
      let open = false;
      for (const point of points) {
        const p = project(point, camera, spin, width, height);
        if (!p) {
          open = false;
          continue;
        }
        if (open) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
        open = true;
      }
      ctx.stroke();
    }

    function draw(now: number) {
      if (!ctx) return;
      // the home globe keeps the whole universe hidden until the story reaches the end of the regions
      const shown = String(satellite.universe);
      if (ctx.canvas.style.opacity !== shown) ctx.canvas.style.opacity = shown;
      const calm = still.matches;
      const scrollable = document.documentElement.scrollHeight - innerHeight;
      const scroll = calm ? 0 : Math.min(1, scrollY / Math.max(1, scrollable));
      const ease = calm ? 1 : 0.04;
      camera.yaw += (pointer.nx * 0.35 - camera.yaw) * ease;
      camera.pitch += (0.5 + pointer.ny * 0.15 - scroll * 0.3 - camera.pitch) * ease;
      camera.distance += (2.6 - scroll * 1.3 - camera.distance) * ease;
      const spin = calm ? 0.6 : now * 0.00003;
      const reach = Math.max(width, height);

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      const core = project({ x: 0, y: 0, z: 0 }, camera, spin, width, height);
      if (core) {
        glow(core.x, core.y, reach * 0.55, tones[2] ?? "", 0.22);
        glow(core.x, core.y, reach * 0.16, gold, 0.16);
      }
      // the home globe shrinks onto the galaxy's core; once it has, the core is a small white dot
      const box = ctx.canvas.getBoundingClientRect();
      Object.assign(satellite, {
        on: Boolean(core),
        x: (core?.x ?? 0) + box.left,
        y: (core?.y ?? 0) + box.top,
      });
      if (core && satellite.handoff > 0) {
        ctx.globalAlpha = satellite.handoff;
        ctx.fillStyle = tones[3] ?? gold;
        ctx.beginPath();
        ctx.arc(core.x, core.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // perspective grid floor, drifting toward the viewer
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.07;
      const drift = calm ? 0 : (now * 0.00012) % 0.5;
      for (let i = -6; i <= 6; i++) {
        const along = Array.from({ length: 13 }, (_, j) => ({
          x: i * 0.5,
          y: 0.9,
          z: j * 0.5 - 3,
        }));
        const across = Array.from({ length: 13 }, (_, j) => ({
          x: j * 0.5 - 3,
          y: 0.9,
          z: i * 0.5 + drift,
        }));
        path(along, 0);
        path(across, 0);
      }

      // orbit rings with a satellite each
      for (const [radius, speed] of [
        [1.35, 0.00016],
        [1.62, -0.0001],
      ] as const) {
        ctx.globalAlpha = 0.16;
        path(
          Array.from({ length: 97 }, (_, k) => {
            const a = (k / 96) * Math.PI * 2;
            return { x: Math.cos(a) * radius, y: 0, z: Math.sin(a) * radius };
          }),
          spin,
        );
        const a = calm ? radius : now * speed;
        const sat = project(
          { x: Math.cos(a) * radius, y: 0, z: Math.sin(a) * radius },
          camera,
          spin,
          width,
          height,
        );
        if (sat) stamp(0, sat.x, sat.y, 14, 0.9);
      }

      // stars
      const nodes: [number, number][] = [];
      pulses.splice(0, pulses.findLastIndex((p) => now - p.t > PULSE_MS) + 1);
      stars.forEach((star, i) => {
        const p = project(star, camera, spin, width, height);
        if (!p) return;
        let [x, y] = [p.x, p.y];
        const [rx, ry] = repel(x, y, pointer.x, pointer.y, 140);
        x += rx;
        y += ry;
        for (const pulse of pulses) {
          const age = now - pulse.t;
          const d = Math.hypot(x - pulse.x, y - pulse.y) || 1;
          const band = Math.abs(d - age * 0.6);
          if (band >= 40) continue;
          const push = (1 - band / 40) * 16 * (1 - age / PULSE_MS);
          x += ((x - pulse.x) / d) * push;
          y += ((y - pulse.y) / d) * push;
        }
        const r = Math.min(3.4, star.size * p.scale * 2.6);
        const twinkle = calm ? 1 : 0.75 + 0.25 * Math.sin(now * 0.002 + i);
        const passing = Math.min(1, Math.max(0, (3 - p.scale) / 1.5)); // fade stars the camera flies through
        ctx.globalAlpha = Math.min(1, 0.35 + p.scale * 1.2) * twinkle * passing;
        ctx.fillStyle = tones[star.tone] ?? gold;
        if (r < 1.1) ctx.fillRect(x - r, y - r, r * 2, r * 2);
        else {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          if (star.size > 1.8) stamp(star.tone, x, y, r * 6, 0.18 * passing);
        }
        if (i < NODES) nodes.push([x, y]);
      });

      // constellation threads between nearby bright stars
      ctx.strokeStyle = gold;
      for (let a = 0; a < nodes.length; a++) {
        for (let b = a + 1; b < nodes.length; b++) {
          const [ax, ay] = nodes[a] ?? [0, 0];
          const [bx, by] = nodes[b] ?? [0, 0];
          const d = Math.hypot(ax - bx, ay - by);
          if (d >= LINK_PX) continue;
          ctx.globalAlpha = (1 - d / LINK_PX) * 0.22;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }

      for (const pulse of pulses) {
        // rAF timestamps can predate a click's performance.now(), so age may be negative
        const age = Math.max(0, now - pulse.t);
        ctx.globalAlpha = (1 - age / PULSE_MS) * 0.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, age * 0.6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    function frame(now: number) {
      draw(now);
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (!raf && visible && !still.matches) raf = requestAnimationFrame(frame);
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(devicePixelRatio, 1.75);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = makeGalaxy(starCount(width, height));
      if (!raf) draw(performance.now());
    }
    function untilt() {
      for (const name of ["--holo-rx", "--holo-ry", "--holo-mx", "--holo-my"]) {
        tilted?.style.removeProperty(name);
      }
      tilted = null;
    }
    function onMove(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.nx = (e.clientX / innerWidth) * 2 - 1;
      pointer.ny = (e.clientY / innerHeight) * 2 - 1;
      if (still.matches || e.pointerType !== "mouse") return;
      const card = e.target instanceof Element ? e.target.closest<HTMLElement>(".holo") : null;
      if (card !== tilted) untilt();
      if (!card) return;
      tilted = card;
      const box = card.getBoundingClientRect();
      const mx = (e.clientX - box.left) / box.width;
      const my = (e.clientY - box.top) / box.height;
      card.style.setProperty("--holo-rx", `${((0.5 - my) * 8).toFixed(2)}deg`);
      card.style.setProperty("--holo-ry", `${((mx - 0.5) * 10).toFixed(2)}deg`);
      card.style.setProperty("--holo-mx", `${(mx * 100).toFixed(1)}%`);
      card.style.setProperty("--holo-my", `${(my * 100).toFixed(1)}%`);
    }
    function onLeave() {
      pointer.x = pointer.y = -1e4;
      untilt();
    }
    function onDown() {
      if (still.matches || !raf) return;
      pulses.push({ x: pointer.x, y: pointer.y, t: performance.now() });
      if (pulses.length > 6) pulses.shift();
    }
    function onMotionChange() {
      stop();
      untilt();
      if (still.matches) draw(performance.now());
      else start();
    }

    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) start();
      else stop();
    });
    watcher.observe(canvas);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    still.addEventListener("change", onMotionChange);
    start();
    return () => {
      stop();
      satellite.on = false;
      satellite.universe = 1;
      canvas.style.removeProperty("opacity");
      untilt();
      resizer.disconnect();
      watcher.disconnect();
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      still.removeEventListener("change", onMotionChange);
    };
  }, []);

  return <canvas ref={ref} className="universe__cosmos" aria-hidden="true" />;
}
