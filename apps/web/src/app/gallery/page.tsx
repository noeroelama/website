import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { PageHero } from "@/components/page-hero";
import { AlbumCards } from "@/components/album-cards";
import {
  FilterBar,
  FilterChoice,
  FilterSearch,
  ListPage,
  ListResults,
  eventCategoryPills,
} from "@/components/list-filters";
import { CardsSkeleton } from "@/components/site-skeleton";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { Localized } from "@/i18n/localized";
import {
  TIME_RANGES,
  albumQuery,
  albumRegionsOf,
  albumsHref,
  pageOfAlbums,
} from "@/lib/event-query";
import { publicAlbums } from "@/server/gallery";

export const metadata: Metadata = { title: "Gallery" };

export default function GalleryPage({ searchParams }: PageProps<"/gallery">) {
  return (
    <ListPage
      hero={
        <Localized render={(t) => <PageHero title={t.pages.gallery} cue={t.about.scrollCue} />} />
      }
    >
      <Suspense fallback={<CardsSkeleton bar />}>
        <AlbumList searchParams={searchParams} />
      </Suspense>
    </ListPage>
  );
}

async function AlbumList({ searchParams }: Pick<PageProps<"/gallery">, "searchParams">) {
  const t = DICTIONARIES[languageFrom((await cookies()).get(LANG_COOKIE)?.value)];
  const query = albumQuery(await searchParams);
  const albums = await publicAlbums();
  const { items, page, pages } = pageOfAlbums(albums, query);
  const filtered =
    query.category !== null || query.q !== null || query.region !== null || query.time !== null;
  return (
    <>
      <FilterBar
        action="/gallery"
        state={query}
        submitLabel={t.events.search}
        pills={eventCategoryPills(t.events, query.category, (category) =>
          albumsHref({ ...query, category }),
        )}
        clear={filtered ? t.events.clear : undefined}
      >
        <FilterChoice
          icon="date"
          label={t.events.period}
          name="time"
          value={query.time ?? ""}
          all={t.events.allPeriods}
          options={TIME_RANGES.filter((range) => range !== "custom")}
          labelOf={(range) => t.events.periodOptions[range]}
        />
        <FilterChoice
          icon="region"
          label={t.events.region}
          name="region"
          value={query.region ?? ""}
          all={t.events.allRegions}
          options={albumRegionsOf(albums)}
        />
        <FilterSearch
          label={t.events.search}
          placeholder={t.events.searchPlaceholder}
          defaultValue={query.q ?? ""}
        />
      </FilterBar>

      <ListResults
        count={items.length}
        empty={t.gallery.empty}
        page={page}
        pages={pages}
        hrefOf={(n) => albumsHref(query, n)}
        label={t.news.pagination}
      >
        <AlbumCards items={items} t={t} />
      </ListResults>
    </>
  );
}
