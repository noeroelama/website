/** Pure maths for the particle universe behind Home and About (drawn by components/universe.tsx). */

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** tone: 0 gold, 1 rose, 2 crimson, 3 white (index into the brand colours read from CSS). */
export interface Star extends Point3 {
  size: number;
  tone: number;
}

export interface Camera {
  yaw: number;
  pitch: number;
  distance: number;
  fov: number;
}

/** Fewer stars on small screens, capped so large screens stay cheap to draw. */
export function starCount(width: number, height: number): number {
  return Math.min(520, Math.max(140, Math.round((width * height) / 5200)));
}

/** Small seeded generator, so every visit (and the test) gets the same galaxy. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A three-armed spiral disc (85%) inside a loose halo (15%). */
export function makeGalaxy(count: number, seed = 7): Star[] {
  const rand = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const size = 0.4 + rand() ** 3 * 2.2;
    if (rand() < 0.15) {
      const u = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const r = 0.4 + rand() * 1.2;
      const ring = Math.sqrt(1 - u * u) * r;
      return { x: Math.cos(a) * ring, y: u * r, z: Math.sin(a) * ring, size, tone: 3 };
    }
    const r = rand() ** 0.7 * 1.2;
    const angle = ((i % 3) * Math.PI * 2) / 3 + r * 3.4 + ((rand() - 0.5) * 0.6) / (r + 0.3);
    return {
      x: Math.cos(angle) * r + (rand() - 0.5) * 0.12,
      y: (rand() - 0.5) * 0.16 * (1.4 - r),
      z: Math.sin(angle) * r + (rand() - 0.5) * 0.12,
      size,
      tone: r < 0.35 ? (rand() < 0.6 ? 0 : 3) : rand() < 0.55 ? 1 : 2,
    };
  });
}

/** Perspective projection to screen pixels; null when the point is behind the camera. */
export function project(
  p: Point3,
  camera: Camera,
  spin: number,
  width: number,
  height: number,
): { x: number; y: number; scale: number } | null {
  const yaw = spin + camera.yaw;
  const x = p.x * Math.cos(yaw) - p.z * Math.sin(yaw);
  const z1 = p.x * Math.sin(yaw) + p.z * Math.cos(yaw);
  const y = p.y * Math.cos(camera.pitch) - z1 * Math.sin(camera.pitch);
  const depth = p.y * Math.sin(camera.pitch) + z1 * Math.cos(camera.pitch) + camera.distance;
  if (depth < 0.1) return null;
  const scale = camera.fov / depth;
  const unit = Math.max(width, height) * 0.45;
  return { x: width / 2 + x * scale * unit, y: height / 2 + y * scale * unit, scale };
}

/** Screen-space push away from (px, py), strongest at the centre, zero at `radius`. */
export function repel(
  x: number,
  y: number,
  px: number,
  py: number,
  radius: number,
): [number, number] {
  const dx = x - px;
  const dy = y - py;
  const d = Math.hypot(dx, dy);
  if (d === 0 || d >= radius) return [0, 0];
  const force = (1 - d / radius) ** 2 * radius * 0.35;
  return [(dx / d) * force, (dy / d) * force];
}
