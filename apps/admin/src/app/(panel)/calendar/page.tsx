import { inTreeOrder, orgUnitPath } from "@website/domain/organizations";
import { can, canInSomeScope } from "@website/permissions";
import { AccessMessage } from "@/components/access-message";
import { CalendarPage } from "@/components/calendar-page";
import { requireAdminViewer } from "@/server/context";
import { adminReads, calendar } from "@/server/wiring";

export const instant = false;

export default async function AdminCalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireAdminViewer("/calendar", "calendar.read");
  if (typeof viewer === "string") return <AccessMessage reason={viewer} />;
  const { principal } = viewer;
  const asked = (await searchParams)["month"];
  const month =
    typeof asked === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(asked)
      ? asked
      : new Date().toISOString().slice(0, 7);
  const from = new Date(`${month}-01T00:00:00Z`);
  const to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1) - 1);
  const canHolidays = can(principal, "calendar.holidays");
  const periods = canInSomeScope(principal, "calendar.edit") ? await adminReads.listPeriods() : [];
  const active = periods.find((p) => p.status === "active");
  const [items, feedUrl, holidays, units, chapters] = await Promise.all([
    calendar().items(principal, from, to),
    calendar().feedUrl(principal.userId),
    canHolidays ? adminReads.listHolidays() : Promise.resolve(null),
    active ? adminReads.listOrgUnits(active.id) : Promise.resolve([]),
    active ? adminReads.listChapters() : Promise.resolve([]),
  ]);
  // Only the places where this person holds calendar.edit (the action checks again).
  const places = active
    ? [
        ...(can(principal, "calendar.edit") ? [{ value: "region", label: "Whole region" }] : []),
        ...inTreeOrder(units)
          .filter(
            (u) => !u.deletedAt && can(principal, "calendar.edit", { orgUnitPath: orgUnitPath(u) }),
          )
          .map((u) => ({ value: `unit:${u.id}`, label: `Unit: ${u.name}` })),
        ...chapters
          .filter((c) => can(principal, "calendar.edit", { chapterId: c.id }))
          .map((c) => ({ value: `chapter:${c.id}`, label: `Chapter: ${c.name}` })),
      ]
    : [];
  return (
    <CalendarPage
      month={month}
      items={items.map((i) => ({
        id: i.id,
        kind: i.kind,
        title: i.title,
        day: i.day ?? (i.start as Date).toISOString().slice(0, 10),
        time: i.start ? `${i.start.toISOString().slice(11, 16)} UTC` : null,
        href: i.href,
        warnings: [...i.warnings],
        removable: i.id.startsWith("entry:") && places.length > 0,
      }))}
      feedUrl={feedUrl}
      holidays={holidays}
      places={places}
    />
  );
}
