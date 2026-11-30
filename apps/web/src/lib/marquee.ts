/** Motion of the home logo marquee (drawn by components/logo-marquee.tsx). */
const BASE = 0.4; // px per frame while the page is still
const GAIN = 0.35; // extra px per frame for every px the page scrolls per frame

export interface Marquee {
  /** How far the row has moved, 0 up to one copy of the logos (`half`). */
  x: number;
  dir: 1 | -1;
  /** The page's scroll speed (px per frame), smoothed so the row speeds up and coasts down. */
  vel: number;
}

/** One frame: `dy` is how far the page scrolled since the last one. Down goes right, up goes left. */
export function advance(m: Marquee, dy: number, half: number): Marquee {
  const vel = m.vel + (dy - m.vel) * 0.12;
  const dir = Math.abs(vel) > 0.3 ? (vel > 0 ? 1 : -1) : m.dir;
  const x = m.x + dir * (BASE + Math.min(60, Math.abs(vel)) * GAIN);
  return { x: ((x % half) + half) % half, dir, vel };
}
