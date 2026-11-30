import { describe, expect, it } from "vitest";
import { advance, type Marquee } from "../../apps/web/src/lib/marquee";

const HALF = 1000;
const rest: Marquee = { x: 0, dir: 1, vel: 0 };
const run = (from: Marquee, dy: number, frames: number) =>
  Array.from({ length: frames }).reduce<Marquee>((m) => advance(m, dy, HALF), from);

describe("logo marquee motion", () => {
  it("drifts right on its own while the page is still", () => {
    const next = advance(rest, 0, HALF);
    expect(next.dir).toBe(1);
    expect(next.x).toBeGreaterThan(0);
  });

  it("scrolling down keeps it going right and faster; the longer it scrolls the faster", () => {
    const first = advance(rest, 20, HALF);
    const later = run(rest, 20, 10);
    const step = (m: Marquee) => advance(m, 20, HALF).x - m.x;
    expect(first.dir).toBe(1);
    expect(step(later)).toBeGreaterThan(step(rest));
    expect(step(later)).toBeGreaterThan(advance(rest, 0, HALF).x);
  });

  it("scrolling up turns it left, and it keeps going left after the scroll stops", () => {
    const up = run(rest, -20, 10);
    expect(up.dir).toBe(-1);
    const coasting = run(up, 0, 3);
    expect(coasting.dir).toBe(-1);
  });

  it("wraps inside one copy of the logos so the row never ends", () => {
    const right = run({ x: HALF - 1, dir: 1, vel: 0 }, 0, 20);
    expect(right.x).toBeGreaterThanOrEqual(0);
    expect(right.x).toBeLessThan(HALF);
    const left = run({ x: 1, dir: -1, vel: 0 }, 0, 20);
    expect(left.x).toBeGreaterThanOrEqual(0);
    expect(left.x).toBeLessThan(HALF);
  });
});
