import { z } from "zod";
import { safeId, safeText } from "@website/security/validation";
import type { Meeting } from "../meetings";
import { wallTimeToUtc } from "../shared";
import type { LpjReport, Program } from "../programs";
import type { ZoomRequest } from "../zoom";

export type CalendarKind = "meeting" | "zoom" | "milestone" | "lpj" | "holiday" | "entry";
export const CALENDAR_KIND_LABELS: Record<CalendarKind, string> = {
  meeting: "Meeting",
  zoom: "Zoom",
  milestone: "Milestone",
  lpj: "LPJ due",
  holiday: "Holiday",
  entry: "Entry",
};

export interface CalendarItem {
  readonly id: string;
  readonly kind: CalendarKind;
  readonly title: string;
  readonly start: Date | null;
  readonly end: Date | null;
  readonly day: string | null;
  readonly href: string | null;
  readonly warnings: readonly string[];
  readonly note?: string;
}

export const HolidayInputSchema = z
  .object({
    date: z.iso.date("Choose the date."),
    name: safeText(120).pipe(z.string().min(2, "Name the holiday.")),
  })
  .strict();
export type HolidayInput = z.infer<typeof HolidayInputSchema>;
export interface Holiday extends HolidayInput {
  readonly id: string;
}

export const CALENDAR_ENTRY_SCOPES = ["region", "unit", "chapter"] as const;
export type CalendarEntryScope = (typeof CALENDAR_ENTRY_SCOPES)[number];

const validZone = (zone: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};
const wall = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose the time.");

/** A free entry (16.1): one all-day date, or a start and end in the entry's own zone. */
export const CalendarEntryInputSchema = z
  .object({
    title: safeText(120).pipe(z.string().min(2, "Name the entry.")),
    note: safeText(500, { multiline: true, allowEmpty: true }).default(""),
    scope: z.enum(CALENDAR_ENTRY_SCOPES),
    /** The unit or chapter the entry belongs to; null for the whole region. */
    scopeId: safeId.nullable(),
    allDay: z.boolean(),
    date: z.iso.date("Choose the date.").nullable().default(null),
    startsAtLocal: wall.nullable().default(null),
    endsAtLocal: wall.nullable().default(null),
    timeZone: z.string().max(64).nullable().default(null),
  })
  .strict()
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if ((v.scope === "region") !== (v.scopeId === null)) {
      issue(
        "scopeId",
        v.scope === "region" ? "The region has no unit." : "Choose the unit or chapter.",
      );
    }
    if (v.allDay) {
      if (v.date === null) issue("date", "Choose the date.");
      if (v.startsAtLocal !== null || v.endsAtLocal !== null || v.timeZone !== null) {
        issue("allDay", "An all-day entry has a date only.");
      }
      return;
    }
    if (v.date !== null) issue("date", "A timed entry has a start and an end, not a date.");
    if (v.startsAtLocal === null || v.endsAtLocal === null || v.timeZone === null) {
      return issue("startsAtLocal", "Choose the start, the end and the time zone.");
    }
    if (!validZone(v.timeZone)) return issue("timeZone", "Choose a time zone.");
    const start = wallTimeToUtc(v.startsAtLocal, v.timeZone) as Date;
    const end = wallTimeToUtc(v.endsAtLocal, v.timeZone) as Date;
    if (end <= start) issue("endsAtLocal", "The end must be after the start.");
  });
export type CalendarEntryInput = z.infer<typeof CalendarEntryInputSchema>;

export interface CalendarEntry {
  readonly id: string;
  readonly title: string;
  readonly note: string;
  readonly scope: CalendarEntryScope;
  readonly orgUnitId: string | null;
  readonly orgUnitPath: readonly string[];
  readonly chapterId: string | null;
  /** All-day entries only: a calendar date, never an instant. */
  readonly day: string | null;
  readonly startsAt: Date | null;
  readonly endsAt: Date | null;
  readonly timeZone: string | null;
}

/** What is stored, from a validated input; `orgUnitPath` is the unit's path (scope "unit"). */
export function entryFields(
  input: CalendarEntryInput,
  orgUnitPath: readonly string[],
): Omit<CalendarEntry, "id"> {
  const timed = !input.allDay;
  return {
    title: input.title,
    note: input.note,
    scope: input.scope,
    orgUnitId: input.scope === "unit" ? input.scopeId : null,
    orgUnitPath: input.scope === "unit" ? orgUnitPath : [],
    chapterId: input.scope === "chapter" ? input.scopeId : null,
    day: input.allDay ? input.date : null,
    startsAt: timed ? wallTimeToUtc(input.startsAtLocal as string, input.timeZone as string) : null,
    endsAt: timed ? wallTimeToUtc(input.endsAtLocal as string, input.timeZone as string) : null,
    timeZone: input.timeZone,
  };
}

const dayIn = (instant: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(instant);

export function calendarItems(input: {
  readonly meetings: readonly Meeting[];
  readonly zoom: readonly ZoomRequest[];
  readonly programs: readonly Program[];
  readonly lpj: readonly LpjReport[];
  readonly holidays: readonly Holiday[];
  readonly entries?: readonly CalendarEntry[];
  readonly zoomCapacity: number;
  /** Chapter names, so a chapter's booking shows who it is for. */
  readonly chapterNames?: ReadonlyMap<string, string>;
}): CalendarItem[] {
  const holidayOn = new Map(input.holidays.map((h) => [h.date, h.name]));
  const holidayWarning = (start: Date, zone: string) => {
    const name = holidayOn.get(dayIn(start, zone));
    return name ? [`Holiday: ${name}`] : [];
  };
  const approved = input.zoom.filter((z) => z.status === "approved");
  const zoomFull = (m: Meeting) =>
    m.room.zoomRequestId === null &&
    approved.filter((o) => o.startsAt < m.endsAt && m.startsAt < o.endsAt).length >=
      input.zoomCapacity
      ? ["No Zoom licence is free at this time"]
      : [];
  return [
    ...input.meetings
      .filter((m) => !m.cancelledAt)
      .map((m) => ({
        id: `meeting:${m.id}`,
        kind: "meeting" as const,
        title: m.title,
        start: m.startsAt,
        end: m.endsAt,
        day: null,
        href: `/meetings/${m.id}`,
        warnings: [...holidayWarning(m.startsAt, m.timeZone), ...zoomFull(m)],
      })),
    ...input.zoom
      .filter((z) => z.status === "approved" || z.status === "pending")
      .map((z) => ({
        id: `zoom:${z.id}`,
        kind: "zoom" as const,
        title:
          (z.status === "pending" ? `${z.topic} (waiting for approval)` : z.topic) +
          (z.chapterId && input.chapterNames?.get(z.chapterId)
            ? ` · ${input.chapterNames.get(z.chapterId)}`
            : ""),
        start: z.startsAt,
        end: z.endsAt,
        day: null,
        href: "/zoom",
        warnings: holidayWarning(z.startsAt, z.timeZone),
      })),
    ...input.programs
      .filter((p) => p.status === "approved" || p.status === "running")
      .flatMap((p) =>
        p.milestones
          .filter((m) => m.dueOn !== null && m.completedAt === null)
          .map((m) => ({
            id: `milestone:${p.id}:${m.id}`,
            kind: "milestone" as const,
            title: `${p.name}: ${m.title}`,
            start: null,
            end: null,
            day: m.dueOn,
            href: `/programs/${p.id}`,
            warnings: [],
          })),
      ),
    ...input.lpj
      .filter((l) => l.status !== "approved")
      .map((l) => ({
        id: `lpj:${l.id}`,
        kind: "lpj" as const,
        title: `LPJ ${l.plan.name}`,
        start: null,
        end: null,
        day: l.dueOn,
        href: `/lpj/${l.id}`,
        warnings: [],
      })),
    ...(input.entries ?? []).map((e) => {
      const timed = e.startsAt !== null && e.endsAt !== null;
      const clashes = timed
        ? input.meetings
            .filter((m) => !m.cancelledAt && m.startsAt < e.endsAt! && e.startsAt! < m.endsAt)
            .map((m) => `Same time as: ${m.title}`)
        : [];
      return {
        id: `entry:${e.id}`,
        kind: "entry" as const,
        title: e.title,
        start: e.startsAt,
        end: e.endsAt,
        day: e.day,
        href: null,
        warnings: [
          ...(timed
            ? holidayWarning(e.startsAt, e.timeZone as string)
            : holidayOn.has(e.day as string)
              ? [`Holiday: ${holidayOn.get(e.day as string)}`]
              : []),
          ...clashes,
        ],
        ...(e.note && { note: e.note }),
      };
    }),
    ...input.holidays.map((h) => ({
      id: `holiday:${h.id}`,
      kind: "holiday" as const,
      title: h.name,
      start: null,
      end: null,
      day: h.date,
      href: null,
      warnings: [],
    })),
  ];
}

const escapeText = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const utcStamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const dateStamp = (day: string) => day.replace(/-/g, "");
const nextDay = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const code = char.codePointAt(0) as number;
    const bytes = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (size + bytes > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function toIcs(
  items: readonly CalendarItem[],
  options: { name: string; baseUrl: string; now: Date },
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PPIDK Asia dan Oseania//Calendar//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(options.name)}`,
  ];
  for (const item of items) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${item.id.replace(/[^A-Za-z0-9_.:-]/g, "_")}@ppidk`,
      `DTSTAMP:${utcStamp(options.now)}`,
    );
    if (item.day !== null) {
      lines.push(
        `DTSTART;VALUE=DATE:${dateStamp(item.day)}`,
        `DTEND;VALUE=DATE:${dateStamp(nextDay(item.day))}`,
      );
    } else {
      lines.push(`DTSTART:${utcStamp(item.start as Date)}`, `DTEND:${utcStamp(item.end as Date)}`);
    }
    lines.push(`SUMMARY:${escapeText(`[${CALENDAR_KIND_LABELS[item.kind]}] ${item.title}`)}`);
    const description = [...(item.note ? [item.note] : []), ...item.warnings];
    if (description.length) lines.push(`DESCRIPTION:${escapeText(description.join("\n"))}`);
    if (item.href) lines.push(`URL:${options.baseUrl}${item.href}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}
