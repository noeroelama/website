import { describe, expect, it } from "vitest";
import { HISTORY_GAP, HISTORY_START, historyCard } from "../../apps/web/src/lib/history-card";

// Sizes and edges measured on the three reference frames, screen 1915 px wide; left pictures sit
// left of the middle, right ones right of it.
const W = 1915;
const box = (z: number, side: -1 | 1) => {
  const { size, centre, opacity } = historyCard(z);
  const width = size * W;
  const middle = W / 2 + side * centre * W;
  return { width, left: middle - width / 2, right: middle + width / 2, opacity };
};

describe("history pictures follow the reference frames", () => {
  it("frame 1: only the first picture, small and faint, left of the middle", () => {
    const first = box(HISTORY_START, -1);
    expect(first.width).toBeCloseTo(226, -1);
    expect(Math.abs(first.right - 851)).toBeLessThan(20);
    expect(first.opacity).toBeGreaterThan(0.1);
    expect(first.opacity).toBeLessThan(0.45);
  });

  it("frame 2: a big one on the left, a middle one on the right, a faint one behind", () => {
    const head = 2.99;
    const [first, second, third] = [0, 1, 2].map((i) => historyCard(head + i * HISTORY_GAP));
    expect(first.size * W).toBeCloseTo(640, -1);
    expect(Math.abs(box(head, -1).right - 652)).toBeLessThan(20);
    expect(second.size * W).toBeCloseTo(333, -1);
    expect(Math.abs(box(head + HISTORY_GAP, 1).left - 1119)).toBeLessThan(20);
    expect(third.opacity).toBeGreaterThan(0.1);
    expect(third.opacity).toBeLessThan(0.5);
  });

  it("frame 3: one almost tall as the screen on the left, then a right and a left one", () => {
    const head = 1.51;
    const [leaving, right, left] = [0, 1, 2].map((i) => historyCard(head + i * HISTORY_GAP));
    expect(leaving.size * W).toBeCloseTo(1265, -2);
    expect(Math.abs(box(head, -1).right - 352)).toBeLessThan(20);
    expect(right.size * W).toBeCloseTo(447, -1);
    expect(Math.abs(box(head + HISTORY_GAP, 1).left - 1174)).toBeLessThan(20);
    expect(left.size * W).toBeCloseTo(271, -1);
    expect(Math.abs(box(head + 2 * HISTORY_GAP, -1).right - 830)).toBeLessThan(20);
  });

  it("a picture is gone once its inner edge has passed the screen's edge, and while still too far to see", () => {
    expect(historyCard(HISTORY_START).gone).toBe(false);
    const past = (z: number) => box(z, -1).right < 0;
    for (let z = 3; z > 0.5; z -= 0.01) {
      if (historyCard(z).gone) expect(past(z)).toBe(true);
    }
    expect(historyCard(0.9).gone).toBe(true);
    expect(historyCard(20).gone).toBe(true);
  });

  it("the year of the picture up front is lit: rising as it nears, falling as it leaves, and off once it has passed", () => {
    const head = 2.99; // frame 2: the first picture is up front
    expect(historyCard(head).fall).toBe(1);
    expect(historyCard(head + HISTORY_GAP).rise).toBe(0);
    const algae = historyCard(4.29); // frame 3: the picture on its way to the front
    expect(algae.rise).toBeGreaterThan(0.5);
    expect(historyCard(1.51).fall).toBeLessThan(0.1);
    expect(historyCard(-4).fall).toBe(0); // behind the camera: no negative size may light it again
  });
});
