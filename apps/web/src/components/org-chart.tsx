"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Dictionary } from "@/i18n/dictionaries";

type Org = Dictionary["about"]["org"];
type OrgId = keyof Org["names"];

/** The shape of the chart: who each unit reports to. The names come from the dictionary, in both languages. */
const PARENT: Record<OrgId, OrgId | null> = {
  sekjen: null,
  wasekjen: "sekjen",
  sekeks: "wasekjen",
  wasekeks: "sekeks",
  biroSekretariat: "wasekeks",
  biroMutu: "wasekeks",
  bendahara: "wasekjen",
  wabendahara: "bendahara",
  biroKerjaSama: "wabendahara",
  dirPendidikan: "wasekjen",
  dirHubungan: "wasekjen",
  dirKomunikasi: "wasekjen",
  dirSdm: "wasekjen",
  dirPengabdian: "wasekjen",
};

const DIRECTORATES: readonly OrgId[] = [
  "dirPendidikan",
  "dirHubungan",
  "dirKomunikasi",
  "dirSdm",
  "dirPengabdian",
];
const IDS = Object.keys(PARENT) as OrgId[];
const EDGES = IDS.flatMap((id) => {
  const parent = PARENT[id];
  return parent ? [[id, parent] as const] : [];
});

/** The unit and everything above it, the unit first. */
function trail(id: OrgId): OrgId[] {
  const up: OrgId[] = [];
  for (let unit: OrgId | null = id; unit; unit = PARENT[unit]) up.push(unit);
  return up;
}
const kids = (id: OrgId) => IDS.filter((unit) => PARENT[unit] === id);
const depth = (id: OrgId) => trail(id).length - 1;
/** The order AboutStory draws the units in: level by level, the directorates last. */
const step = (id: OrgId) => (DIRECTORATES.includes(id) ? 5 : depth(id));

const BAR = 24; // px: the sideways bar of a connector sits this far above the unit it leads to

/**
 * The organisation chart. Hover, focus or tap a unit to light up its line of command; the detail shows who it reports to and how many
 * units it oversees. The lines are drawn between the measured boxes, so the layout can be plain CSS (and AboutStory can draw them on scroll).
 */
export function OrgChart({ org }: { org: Org }) {
  const [active, setActive] = useState<OrgId | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const draw = () => {
      for (const [id, parent] of EDGES) {
        const from = element.querySelector<HTMLElement>(`.site-about__node[data-id="${parent}"]`);
        const to = element.querySelector<HTMLElement>(`.site-about__node[data-id="${id}"]`);
        const line = element.querySelector(`.site-about__org-line[data-id="${id}"]`);
        if (!from || !to || !line) continue;
        const x1 = from.offsetLeft + from.offsetWidth / 2;
        const y1 = from.offsetTop + from.offsetHeight;
        const x2 = to.offsetLeft + to.offsetWidth / 2;
        const bar = to.offsetTop - Math.min(BAR, (to.offsetTop - y1) / 2);
        line.setAttribute("d", `M${x1} ${y1}V${bar}H${x2}V${to.offsetTop}`);
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const lit = new Set<OrgId>(active ? [...trail(active), ...kids(active)] : []);
  const parent = active ? PARENT[active] : null;
  const below = active ? kids(active).length : 0;

  const label = (id: OrgId) => org.names[id].replace("\n", " "); // the boxes break the name in two, the card does not

  const unit = (id: OrgId) => (
    <button
      key={id}
      type="button"
      data-id={id}
      data-step={step(id)}
      className={`site-about__node${depth(id) < 2 ? " is-lead" : ""}${lit.has(id) ? " is-lit" : ""}${active === id ? " is-active" : ""}`}
      style={{ "--depth": depth(id) } as CSSProperties}
      aria-current={active === id ? "true" : undefined}
      onPointerEnter={() => setActive(id)}
      onFocus={() => setActive(id)}
      onClick={() => setActive(id)}
    >
      {org.names[id]}
    </button>
  );

  return (
    <div ref={stage} className={`site-about__org-stage${active ? " has-active" : ""}`}>
      <svg className="site-about__org-lines" aria-hidden="true">
        {EDGES.map(([id, from]) => (
          <path
            key={id}
            data-id={id}
            pathLength={1}
            className={`site-about__org-line${lit.has(id) && lit.has(from) ? " is-lit" : ""}`}
          />
        ))}
      </svg>

      <aside className="site-about__org-detail" aria-live="polite">
        {active ? (
          <>
            <h3>{label(active)}</h3>
            <p>
              {parent ? (
                <>
                  {org.reportsTo}{" "}
                  <button type="button" onClick={() => setActive(parent)}>
                    {label(parent)}
                  </button>
                </>
              ) : (
                org.top
              )}
            </p>
            {below > 0 ? (
              <p>
                {org.oversees} {below} {below === 1 ? org.unit : org.units}
              </p>
            ) : null}
          </>
        ) : (
          <p>{org.hint}</p>
        )}
      </aside>

      <div className="site-about__org-top">
        {unit("sekjen")}
        {unit("wasekjen")}
      </div>
      <div className="site-about__org-arm site-about__org-arm--left">
        {unit("sekeks")}
        {unit("wasekeks")}
        <div className="site-about__org-pair">
          {unit("biroSekretariat")}
          {unit("biroMutu")}
        </div>
      </div>
      <div className="site-about__org-arm site-about__org-arm--right">
        {unit("bendahara")}
        {unit("wabendahara")}
        {unit("biroKerjaSama")}
      </div>
      <div className="site-about__org-dirs">{DIRECTORATES.map(unit)}</div>
    </div>
  );
}
