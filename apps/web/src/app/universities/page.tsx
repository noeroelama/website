import type { Metadata } from "next";
import Form from "next/form";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { PageHero } from "@/components/page-hero";
import { FieldIcon } from "@/components/site-field-icon";
import { SitePager } from "@/components/site-pager";
import { CardsSkeleton } from "@/components/site-skeleton";
import { SubmitOnChangeSelect } from "@/components/submit-on-change-select";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { Localized } from "@/i18n/localized";
import { countryName } from "@/lib/country-names";
import { pageOfUniversities } from "@/lib/university-query";
import { universityDirectory } from "@/server/universities-directory";

export const metadata: Metadata = { title: "Universitas · Universities" };

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

export default function UniversitiesPage({ searchParams }: PageProps<"/universities">) {
  return (
    <main className="site-lists site-lists--news site-lists--dark">
      <Localized
        render={(t) => <PageHero title={t.universities.title} cue={t.about.scrollCue} />}
      />
      <div className="site-lists__inner">
        <Suspense fallback={<CardsSkeleton bar />}>
          <Directory searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Directory({ searchParams }: Pick<PageProps<"/universities">, "searchParams">) {
  const language = languageFrom((await cookies()).get(LANG_COOKIE)?.value);
  const t = DICTIONARIES[language].universities;
  const params = await searchParams;
  const directory = await universityDirectory();
  const country = first(params["country"]).toUpperCase();
  const query = first(params["q"]).trim().slice(0, 100).toLowerCase();
  const shown = directory
    .filter((c) => country === "" || c.countryCode === country)
    .map((c) => ({
      ...c,
      name: countryName(c.countryCode, language),
      campuses: c.campuses.filter(
        (u) => query === "" || `${u.name} ${u.city ?? ""}`.toLowerCase().includes(query),
      ),
    }))
    .filter((c) => c.campuses.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, language));
  const { visible, pages, page } = pageOfUniversities(shown, Number(first(params["page"])));
  const hrefOf = (n: number) => {
    const search = new URLSearchParams();
    if (country) search.set("country", country);
    if (query) search.set("q", query);
    if (n > 1) search.set("page", String(n));
    const text = search.toString();
    return text ? `/universities?${text}` : "/universities";
  };

  return (
    <>
      <Form
        className="site-lists__bar"
        action="/universities"
        scroll={false}
        key={`${country}|${query}`}
      >
        <div className="site-lists__fields">
          <label className="site-lists__field">
            <span className="site-lists__field-label">
              <FieldIcon name="region" className="site-lists__field-label-icon" />
              {t.country}
            </span>
            <span className="site-lists__field-controls">
              <span className="site-lists__box">
                <FieldIcon name="region" className="site-lists__box-icon" />
                <SubmitOnChangeSelect className="ui-input" name="country" defaultValue={country}>
                  <option value="">{t.allCountries}</option>
                  {directory.map((c) => (
                    <option key={c.countryCode} value={c.countryCode}>
                      {countryName(c.countryCode, language)}
                    </option>
                  ))}
                </SubmitOnChangeSelect>
              </span>
            </span>
          </label>
          <label className="site-lists__field">
            <span className="site-lists__field-label">
              <FieldIcon name="search" className="site-lists__field-label-icon" />
              {t.search}
            </span>
            <span className="site-lists__field-controls">
              <span className="site-lists__box">
                <FieldIcon name="search" className="site-lists__box-icon" />
                <input className="ui-input" name="q" maxLength={100} defaultValue={query} />
              </span>
            </span>
          </label>
          <button className="site-lists__bar-submit" type="submit">
            {t.searchButton}
          </button>
        </div>
      </Form>
      {visible.length === 0 ? <p>{t.empty}</p> : null}
      {visible.map((c) => (
        <section key={c.countryCode}>
          <h2>
            <a href={`/map?country=${c.countryCode}`}>{c.name}</a> <small>({c.total})</small>
          </h2>
          <ul>
            {c.campuses.map((u) => (
              <li key={u.id}>
                {u.name}
                {u.city ? <small> · {u.city}</small> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {pages > 1 && <SitePager page={page} pages={pages} hrefOf={hrefOf} label={t.pagination} />}
    </>
  );
}
