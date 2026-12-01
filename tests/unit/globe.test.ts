import { describe, expect, it } from "vitest";
import {
  arc,
  flightFor,
  flightView,
  handoff,
  fromLonLat,
  orbitFade,
  skipRange,
  orthographic,
  sphere,
  stepsFor,
  toLonLat,
} from "../../apps/web/src/lib/globe";
import { countryBox } from "../../packages/ui/src/map-view";

// the countries of the active PPI chapters (a Netherlands chapter sits outside the map's regions)
const PPI_COUNTRIES = ["NZ", "AU", "MY", "SG", "JP", "IN", "UZ", "NL"];
const FLIGHT = flightFor(PPI_COUNTRIES);
const STEPS = stepsFor(FLIGHT);

describe("globe maths for the home and about stage", () => {
  it("converts between degrees and the country map's Mercator coordinates", () => {
    const [x, y] = fromLonLat(103.82, 1.35); // Singapore
    const box = countryBox("SG");
    expect(box).not.toBeNull();
    if (!box) return;
    expect(x).toBeGreaterThanOrEqual(box.x - 1);
    expect(x).toBeLessThanOrEqual(box.x + box.width + 1);
    expect(y).toBeGreaterThanOrEqual(box.y - 1);
    expect(y).toBeLessThanOrEqual(box.y + box.height + 1);
    const [lon, lat] = toLonLat(x, y);
    expect(lon).toBeCloseTo(103.82, 6);
    expect(lat).toBeCloseTo(1.35, 6);
  });

  it("turns the sphere so the viewed point faces the camera", () => {
    const view = { lon: 110, lat: 5, zoom: 1, rise: 0.5 };
    const centre = orthographic(110, 5, view);
    expect(centre.x).toBeCloseTo(0);
    expect(centre.y).toBeCloseTo(0);
    expect(centre.z).toBeCloseTo(1);
    const east = orthographic(200, 0, { ...view, lat: 0 });
    expect(east.x).toBeCloseTo(1);
    expect(east.z).toBeCloseTo(0);
    const north = orthographic(110, 50, { ...view, lat: 0 });
    expect(north.y).toBeLessThan(0); // screen y grows downward
    expect(orthographic(-70, -5, view).z).toBeCloseTo(-1);
  });

  it("spreads points evenly over the sphere", () => {
    const points = sphere(2000);
    expect(points).toHaveLength(2000);
    const north = points.filter(([, lat]) => lat > 0).length;
    expect(Math.abs(north - 1000)).toBeLessThan(5);
    for (const [lon, lat] of points) {
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(lon).toBeGreaterThanOrEqual(-180);
      expect(lon).toBeLessThanOrEqual(180);
    }
  });

  it("lifts a flight arc off the surface between its two ends", () => {
    const path = arc([106.8, -6.2], [139.7, 35.7], 24);
    expect(path).toHaveLength(25);
    expect(path[0]).toMatchObject({ lon: expect.closeTo(106.8, 5) as number, alt: 0 });
    expect(path.at(-1)?.lat).toBeCloseTo(35.7, 5);
    expect(path.at(-1)?.alt).toBeCloseTo(0, 9);
    expect(path[12]?.alt).toBeGreaterThan(0.05);
  });

  it("flies to every PPI country once, region by region", () => {
    const codes = FLIGHT.flatMap((stop) => stop.codes);
    expect([...codes].sort()).toEqual([...PPI_COUNTRIES].sort());
    expect(FLIGHT.map((stop) => stop.region)).toEqual([
      "southeastAsia",
      "eastAsia",
      "southAsia",
      "middleAsia",
      "oceania",
      "others",
    ]);
  });

  it("follows the chapters: a new PPI country joins its region, a repeat counts once, none means no flight", () => {
    const stop = flightFor([...PPI_COUNTRIES, "TH", "JP"]).find(
      (s) => s.region === "southeastAsia",
    );
    expect(stop?.codes).toEqual(["MY", "SG", "TH"]);
    expect(flightFor(["TH", "TH"]).flatMap((s) => s.codes)).toEqual(["TH"]);
    expect(flightFor([])).toEqual([]);
    expect(stepsFor([])).toEqual([{ kind: "hero" }, { kind: "overview" }, { kind: "orbit" }]);
  });

  it("scrolls through each region, then each of its countries, between the hero and the overview", () => {
    expect(STEPS[0]).toEqual({ kind: "hero" });
    expect(STEPS.at(-2)).toEqual({ kind: "overview" });
    expect(STEPS.at(-1)).toEqual({ kind: "orbit" }); // the globe shrinks onto the universe's satellite
    expect(STEPS).toHaveLength(1 + FLIGHT.length + PPI_COUNTRIES.length + 2);
    FLIGHT.forEach((stop, region) => {
      const at = STEPS.findIndex((step) => step.kind === "region" && step.region === region);
      expect(STEPS.slice(at + 1, at + 1 + stop.codes.length)).toEqual(
        stop.codes.map((code) => ({ kind: "country", region, code })),
      );
    });
  });

  it("shrinks the globe onto the satellite over the last scroll step only", () => {
    const last = STEPS.length - 1;
    expect(handoff(0, last)).toBe(0);
    expect(handoff(last - 1, last)).toBe(0);
    expect(handoff(last - 0.5, last)).toBeCloseTo(0.5);
    expect(handoff(last, last)).toBe(1);
  });

  it("shows the skip button from the first country until the hand-off step", () => {
    const [from, to] = skipRange(STEPS);
    expect(STEPS[from]?.kind).toBe("country");
    expect(STEPS.slice(0, from).filter((s) => s.kind === "country")).toHaveLength(0);
    expect(STEPS[to]?.kind).toBe("orbit"); // it slides out as the globe heads for the universe
    expect(to).toBe(STEPS.length - 1);
    const none = stepsFor([]); // no chapters: hero, overview, orbit
    expect(none[skipRange(none)[0]]?.kind).toBe("overview");
  });

  it("keeps the universe hidden until the globe reaches the end of the regions, then fades it in", () => {
    const last = STEPS.length - 1;
    expect(orbitFade(0, last)).toBe(0);
    expect(orbitFade(last - 2, last)).toBe(0); // the last country step
    expect(orbitFade(last - 1, last)).toBe(0); // the overview: the end of the regions
    expect(orbitFade(last - 0.75, last)).toBeCloseTo(0.5);
    expect(orbitFade(last - 0.5, last)).toBe(1);
    expect(orbitFade(last, last)).toBe(1);
  });

  it("eases the camera between key views as the page scrolls", () => {
    const keys = [
      { lon: 350, lat: 0, zoom: 1, rise: 0.5 },
      { lon: 10, lat: 20, zoom: 3, rise: 0.5 },
      { lon: 40, lat: 0, zoom: 2, rise: 0.8 },
    ];
    expect(flightView(0, keys)).toEqual({ view: keys[0], stop: 0 });
    expect(flightView(1, keys)).toEqual({ view: keys[2], stop: 2 });
    expect(flightView(0.5, keys)).toEqual({ view: keys[1], stop: 1 });
    const between = flightView(0.25, keys);
    expect(between.view.zoom).toBeCloseTo(2);
    expect(between.view.lon).toBeCloseTo(360); // the short way round, through 0°
    expect(flightView(0.05, keys).view).toEqual(keys[0]); // holds near a key
  });
});
