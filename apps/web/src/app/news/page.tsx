import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { NEWS_CATEGORIES } from "@website/domain/content";
import { PageHero } from "@/components/page-hero";
import { NewsCards } from "@/components/news-cards";
import { FieldIcon } from "@/components/site-field-icon";
import { SitePager } from "@/components/site-pager";
import { CardsSkeleton } from "@/components/site-skeleton";
import { SubmitOnChangeSelect } from "@/components/submit-on-change-select";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { Localized } from "@/i18n/localized";
import { newsHref, newsQuery, NEWS_TIME_RANGES, pageOfNews } from "@/lib/news-query";
import { publicNews } from "@/server/news";

export const metadata: Metadata = { title: "News" };

export default function NewsPage({ searchParams }: PageProps<"/news">) {
  return (
    <main className="site-lists site-lists--news site-lists--dark">
      <Localized render={(t) => <PageHero title={t.pages.news} cue={t.about.scrollCue} />} />
      <div className="site-lists__inner">
        <Suspense fallback={<CardsSkeleton bar />}>
          <NewsList searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function NewsList({ searchParams }: Pick<PageProps<"/news">, "searchParams">) {
  const query = newsQuery(await searchParams);
  const language = languageFrom((await cookies()).get(LANG_COOKIE)?.value);
  const t = DICTIONARIES[language];
  const all = await publicNews();
  const { items, page, pages } = pageOfNews(all, query);
  const filtered =
    query.category !== null || query.tag !== null || query.q !== null || query.time !== null;
  return (
    <>
      <Form className="site-lists__bar" action="/news" scroll={false} key={JSON.stringify(query)}>
        <div className="site-lists__fields">
          <label className="site-lists__field">
            <span className="site-lists__field-label">
              <FieldIcon name="date" className="site-lists__field-label-icon" />
              {t.events.period}
            </span>
            <span className="site-lists__field-controls">
              <span className="site-lists__box">
                <FieldIcon name="date" className="site-lists__box-icon" />
                <SubmitOnChangeSelect
                  className="ui-input"
                  name="time"
                  defaultValue={query.time ?? "year"}
                >
                  <option value="">{t.events.allPeriods}</option>
                  {NEWS_TIME_RANGES.map((range) => (
                    <option key={range} value={range}>
                      {t.events.periodOptions[range]}
                    </option>
                  ))}
                </SubmitOnChangeSelect>
              </span>
            </span>
          </label>
          <label className="site-lists__field">
            <span className="site-lists__field-label">
              <FieldIcon name="search" className="site-lists__field-label-icon" />
              {t.news.search}
            </span>
            <span className="site-lists__field-controls">
              <span className="site-lists__box">
                <FieldIcon name="search" className="site-lists__box-icon" />
                <input
                  className="ui-input"
                  type="search"
                  name="q"
                  placeholder={t.news.searchPlaceholder}
                  defaultValue={query.q ?? ""}
                />
              </span>
            </span>
          </label>
          {query.tag && <input type="hidden" name="tag" value={query.tag} />}
          <button className="site-lists__bar-submit" type="submit">
            {t.news.search}
          </button>
        </div>
        <div className="site-lists__pills">
          {[null, ...NEWS_CATEGORIES].map((category) => {
            const active = (query.category ?? null) === category;
            return (
              <Link
                className="site-lists__pill"
                aria-current={active ? "true" : undefined}
                href={newsHref({ ...query, category: active ? null : category, page: 1 }, 1)}
                scroll={false}
                key={category ?? "all"}
              >
                {category === null ? t.news.allCategories : t.news.categories[category]}
              </Link>
            );
          })}
          {filtered && (
            <Link href="/news" className="site-lists__bar-clear" scroll={false}>
              {t.news.clear}
            </Link>
          )}
        </div>
      </Form>

      {items.length === 0 ? (
        <p className="site-muted">{t.news.empty}</p>
      ) : (
        <NewsCards items={items} t={t} />
      )}
      {pages > 1 && (
        <SitePager
          page={page}
          pages={pages}
          hrefOf={(n) => newsHref(query, n)}
          label={t.news.pagination}
        />
      )}
    </>
  );
}
