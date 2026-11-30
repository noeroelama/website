import { describe, expect, it } from "vitest";
import { makeGalaxy, project, repel, starCount } from "../../apps/web/src/lib/universe";

const camera = { yaw: 0, pitch: 0, distance: 3, fov: 1 };

describe("universe backdrop maths", () => {
  it("scales the number of stars with the screen, within limits", () => {
    expect(starCount(320, 640)).toBe(140);
    expect(starCount(1440, 900)).toBeGreaterThan(starCount(1024, 768));
    expect(starCount(3840, 2160)).toBe(520);
  });

  it("builds the same galaxy for the same seed, inside the unit halo", () => {
    const a = makeGalaxy(200, 7);
    expect(a).toEqual(makeGalaxy(200, 7));
    expect(a).not.toEqual(makeGalaxy(200, 8));
    expect(a).toHaveLength(200);
    for (const s of a) {
      expect(Math.hypot(s.x, s.y, s.z)).toBeLessThanOrEqual(1.7);
      expect(s.tone).toBeGreaterThanOrEqual(0);
      expect(s.tone).toBeLessThan(4);
    }
  });

  it("projects the centre to the middle of the screen and nearer points larger", () => {
    const centre = project({ x: 0, y: 0, z: 0 }, camera, 0, 800, 600);
    expect(centre).toMatchObject({ x: 400, y: 300 });
    const near = project({ x: 0, y: 0, z: -1 }, camera, 0, 800, 600);
    const far = project({ x: 0, y: 0, z: 1 }, camera, 0, 800, 600);
    expect(near?.scale).toBeGreaterThan(far?.scale ?? Infinity);
  });

  it("hides points behind the camera", () => {
    expect(project({ x: 0, y: 0, z: -3.5 }, camera, 0, 800, 600)).toBeNull();
  });

  it("pushes points away from the pointer, and not at all outside its reach", () => {
    const [dx, dy] = repel(110, 100, 100, 100, 120);
    expect(dx).toBeGreaterThan(0);
    expect(dy).toBe(0);
    expect(repel(400, 100, 100, 100, 120)).toEqual([0, 0]);
  });
});
