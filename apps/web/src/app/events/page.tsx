import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { PageHero } from "@/components/page-hero";
import { EventCards } from "@/components/event-cards";
import { FieldIcon } from "@/components/site-field-icon";
import { SitePager } from "@/components/site-pager";
import { CardsSkeleton } from "@/components/site-skeleton";
import { SubmitOnChangeSelect } from "@/components/submit-on-change-select";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { Localized } from "@/i18n/localized";
import {
  EVENT_CATEGORIES,
  TIME_RANGES,
  eventQuery,
  eventsHref,
  pageOfEvents,
  regionsOf,
} from "@/lib/event-query";
import { publicEvents } from "@/server/events";

export const metadata: Metadata = { title: "Events" };

export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <main className="site-lists site-lists--news site-lists--dark">
      <Localized render={(t) => <PageHero title={t.pages.events} cue={t.about.scrollCue} />} />
      <div className="site-lists__inner">
        <Suspense fallback={<CardsSkeleton bar />}>
          <EventList searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function EventList({ searchParams }: Pick<PageProps<"/events">, "searchParams">) {
  const query = eventQuery(await searchParams);
  const language = languageFrom((await cookies()).get(LANG_COOKIE)?.value);
  const t = DICTIONARIES[language];
  const all = await publicEvents();
  const regions = regionsOf(all);
  const { items, page, pages } = pageOfEvents(all, query);
  const filtered =
    query.category !== null ||
    query.q !== null ||
    query.region !== null ||
    query.from !== null ||
    query.to !== null;
  return (
    <>
      <Form className="site-lists__bar" action="/events" scroll={false} key={JSON.stringify(query)}>
        <div className="site-lists__fields">
          <label className="site-lists__field">
            <span className="site-lists__field-label">
              <FieldIcon name="date" className="site-lists__field-label-icon" />
              {t.events.period}
            </span>
            <span className="site-lists__field-controls">
              <span className="site-lists__box">
                <FieldIcon name="date" className="site-lists__box-icon" />
                <SubmitOnChangeSelect className="ui-input" name="time" defaultValue={query.time}>
                  {TIME_RANGES.filter((range) => range !== "custom").map((range) => (
                    <option key={range} value={range}>
                      {t.events.periodOptions[range]}
                    </option>
                  ))}
                </SubmitOnChangeSelect>
              </span>
              {query.time === "custom" && (
                <>
                  <span className="site-lists__box">
                    <FieldIcon name="date" className="site-lists__box-icon" />
                    <input
                      className="ui-input"
                      type="date"
                      name="from"
                      defaultValue={query.from ?? ""}
                    />
                  </span>
                  <span aria-hidden="true">–</span>
                  <span className="site-lists__box">
                    <FieldIcon name="date" className="site-lists__box-icon" />
                    <input
                      className="ui-input"
                      type="date"
                      name="to"
                      defaultValue={query.to ?? ""}
                    />
                  </span>
                </>
              )}
            </span>
          </label>
          <label className="site-lists__field">
            <span className="site-lists__field-label">
              <FieldIcon name="region" className="site-lists__field-label-icon" />
              {t.events.region}
            </span>
            <span className="site-lists__field-controls">
              <span className="site-lists__box">
                <FieldIcon name="region" className="site-lists__box-icon" />
                <SubmitOnChangeSelect
                  className="ui-input"
                  name="region"
                  defaultValue={query.region ?? ""}
                >
                  <option value="">{t.events.allRegions}</option>
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </SubmitOnChangeSelect>
              </span>
            </span>
          </label>
          <label className="site-lists__field">
            <span className="site-lists__field-label">
              <FieldIcon name="search" className="site-lists__field-label-icon" />
              {t.events.search}
            </span>
            <span className="site-lists__field-controls">
              <span className="site-lists__box">
                <FieldIcon name="search" className="site-lists__box-icon" />
                <input
                  className="ui-input"
                  type="search"
                  name="q"
                  placeholder={t.events.searchPlaceholder}
                  defaultValue={query.q ?? ""}
                />
              </span>
            </span>
          </label>
          <button className="site-lists__bar-submit" type="submit">
            {t.events.search}
          </button>
        </div>
        <div className="site-lists__pills">
          {EVENT_CATEGORIES.map((category) => {
            const active = (query.category ?? "all") === category;
            const href = active
              ? eventsHref({ ...query, category: null, page: 1 }, 1)
              : eventsHref({ ...query, category, page: 1 }, 1);
            return (
              <Link
                className="site-lists__pill"
                aria-current={active ? "true" : undefined}
                href={href}
                scroll={false}
                key={category}
              >
                {category === "all"
                  ? t.events.allTypes
                  : category === "other"
                    ? t.events.other
                    : t.events.pillTypes[category]}
              </Link>
            );
          })}
          {filtered && (
            <Link href="/events" className="site-lists__bar-clear" scroll={false}>
              {t.events.clear}
            </Link>
          )}
        </div>
      </Form>

      {items.length === 0 ? (
        <p className="site-muted">{t.events.empty}</p>
      ) : (
        <EventCards items={items} t={t} />
      )}
      {pages > 1 && (
        <SitePager
          page={page}
          pages={pages}
          hrefOf={(n) => eventsHref(query, n)}
          label={t.news.pagination}
        />
      )}
    </>
  );
}
