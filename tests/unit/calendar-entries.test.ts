import { describe, expect, it } from "vitest";
import {
  calendarItems,
  CalendarEntryInputSchema,
  entryFields,
  toIcs,
  type CalendarEntry,
} from "@website/domain/tasks";
import type { Meeting } from "@website/domain/meetings";

const base = { title: "Retreat", note: "", scope: "region", scopeId: null } as const;
const allDay = { ...base, allDay: true, date: "2026-12-24" } as const;
const timed = {
  ...base,
  allDay: false,
  startsAtLocal: "2026-12-24T09:00",
  endsAtLocal: "2026-12-24T10:30",
  timeZone: "Asia/Tokyo",
} as const;

const parse = (input: unknown) => CalendarEntryInputSchema.safeParse(input);
const entry = (input: unknown, id = "e1"): CalendarEntry => ({
  id,
  ...entryFields(CalendarEntryInputSchema.parse(input), ["media"]),
});
const items = (
  entries: CalendarEntry[],
  extra: Partial<Parameters<typeof calendarItems>[0]> = {},
) =>
  calendarItems({
    meetings: [],
    zoom: [],
    programs: [],
    lpj: [],
    holidays: [],
    zoomCapacity: 0,
    entries,
    ...extra,
  });

describe("free calendar entries (16.1)", () => {
  it("an all-day entry is a date, never an instant: it cannot shift with a time zone", () => {
    const [item] = items([entry(allDay)]);
    expect(item).toMatchObject({ id: "entry:e1", kind: "entry", day: "2026-12-24", start: null });
    const ics = toIcs([item as never], {
      name: "x",
      baseUrl: "https://a.example.org",
      now: new Date("2026-11-05T00:00:00Z"),
    });
    expect(ics).toContain("DTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20261225");
    expect(ics).toContain("SUMMARY:[Entry] Retreat");
  });

  it("a timed entry is the wall time of its own zone", () => {
    const [item] = items([entry(timed)]);
    expect(item?.start?.toISOString()).toBe("2026-12-24T00:00:00.000Z");
    expect(item?.end?.toISOString()).toBe("2026-12-24T01:30:00.000Z");
    expect(item?.day).toBeNull();
  });

  it("the input must say what it is: date or times, a scope id when it is not the region", () => {
    expect(parse(allDay).success).toBe(true);
    expect(parse(timed).success).toBe(true);
    expect(parse({ ...allDay, date: null }).success).toBe(false);
    expect(parse({ ...allDay, startsAtLocal: "2026-12-24T09:00" }).success).toBe(false);
    expect(parse({ ...timed, endsAtLocal: "2026-12-24T09:00" }).success).toBe(false);
    expect(parse({ ...timed, timeZone: "Mars/Base" }).success).toBe(false);
    expect(parse({ ...timed, startsAtLocal: null }).success).toBe(false);
    expect(parse({ ...timed, date: "2026-12-24" }).success).toBe(false);
    expect(parse({ ...allDay, scope: "unit" }).success).toBe(false);
    expect(parse({ ...allDay, scope: "chapter", scopeId: "jp" }).success).toBe(true);
    expect(parse({ ...allDay, scopeId: "jp" }).success).toBe(false);
    expect(parse({ ...allDay, extra: 1 }).success).toBe(false);
  });

  it("clashes warn: a holiday, or a meeting at the same time", () => {
    const meeting = {
      id: "m1",
      title: "Rapat",
      startsAt: new Date("2026-12-24T00:30:00Z"),
      endsAt: new Date("2026-12-24T01:00:00Z"),
      timeZone: "Asia/Tokyo",
      cancelledAt: null,
      room: { zoomRequestId: null, externalUrl: null },
    } as unknown as Meeting;
    const result = items([entry(timed, "t"), entry(allDay, "d")], {
      holidays: [{ id: "h", date: "2026-12-24", name: "Libur" }],
      meetings: [meeting],
    });
    expect(result.find((i) => i.id === "entry:t")?.warnings).toEqual([
      "Holiday: Libur",
      "Same time as: Rapat",
    ]);
    expect(result.find((i) => i.id === "entry:d")?.warnings).toEqual(["Holiday: Libur"]);
  });

  it("the note goes into the .ics description, with the warnings", () => {
    const withNote = items([entry({ ...allDay, note: "Bring ID, passport" })]);
    const ics = toIcs(withNote, { name: "x", baseUrl: "https://a.example.org", now: new Date() });
    expect(ics).toContain("DESCRIPTION:Bring ID\\, passport");
  });
});
