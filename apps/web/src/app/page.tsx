import { cookies } from "next/headers";
import { Suspense, type CSSProperties } from "react";
import { CardRail, RailMoreCard } from "@/components/card-rail";
import { PastEventCards } from "@/components/event-cards";
import { NewsRailCards } from "@/components/news-cards";
import { SlideContent } from "@/components/ppi-slider";
import { Globe } from "@/components/globe";
import { LogoMarquee } from "@/components/logo-marquee";
import { EventsParallax } from "@/components/scroll-motion";
import { SkipLink } from "@/components/skip-link";
import { Universe } from "@/components/universe";
import { HomeCardsSkeleton, HomeEventsSkeleton, LinesSkeleton } from "@/components/site-skeleton";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { Localized } from "@/i18n/localized";
import { homeEvents } from "@/lib/event-query";
import { flightFor, stepsFor } from "@/lib/globe";
import { activeChapters } from "@/server/chapters";
import { publicEvents } from "@/server/events";
import { publicNews } from "@/server/news";
import { publicSponsors } from "@/server/sponsors";
import { publicWelcome } from "@/server/welcome";
import { logger } from "@/server/session";

/** The sponsors of the active period as an endless logo row (repeated to fill the width); nothing is shown while there are none. */
async function SponsorStrip() {
  const language = languageFrom((await cookies()).get(LANG_COOKIE)?.value);
  const { sponsors } = await publicSponsors().catch((error: unknown) => {
    logger().error("home_sponsors_failed", { error: String(error) });
    return { sponsors: [] };
  });
  if (sponsors.length === 0) return null;
  return (
    <div className="home-partners">
      <div className="home-section past-events">
        <div className="card-rail__head">
          <h2>{DICTIONARIES[language].home.partnersHeading}</h2>
        </div>
      </div>
      <section className="home-logos" aria-label={DICTIONARIES[language].home.sponsorLabel}>
        <LogoMarquee>
          {Array.from({ length: Math.ceil(10 / sponsors.length) }).flatMap((_, copy) =>
            sponsors.map((s) => (
              <li key={`${s.id}-${copy}`} className="home-logos__item">
                <a href="/sponsorship">
                  {s.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Storage serves sized WebP
                    <img
                      className="home-logos__mark"
                      src={s.logo.thumbUrl}
                      alt={s.name}
                      loading="lazy"
                    />
                  ) : (
                    <span className="home-logos__mark home-logos__mark--text">{s.name}</span>
                  )}
                </a>
              </li>
            )),
          )}
        </LogoMarquee>
      </section>
    </div>
  );
}

/** The real finished events (else the coming ones) as a wide sideways card row; nothing is shown while there are none. */
async function PastEvents() {
  const language = languageFrom((await cookies()).get(LANG_COOKIE)?.value);
  const t = DICTIONARIES[language];
  const { kind, items } = await publicEvents()
    .then((all) => homeEvents(all, new Date()))
    .catch((error: unknown) => {
      logger().error("home_past_events_failed", { error: String(error) });
      return { kind: "past" as const, items: [] };
    });
  if (items.length === 0) return null;
  return (
    <section className="home-events">
      <EventsParallax />
      <div className="home-events__inner">
        <CardRail
          title={kind === "past" ? t.home.eventsHeading : t.home.eventsUpcomingHeading}
          previous={t.home.scrollPrevious}
          next={t.home.scrollNext}
          action={
            <a className="card-rail__all" href="/events">
              {t.home.eventsAll}
            </a>
          }
        >
          <PastEventCards items={items} t={t} />
          <RailMoreCard className="event-wide" href="/events" label={t.home.exploreMore} />
        </CardRail>
      </div>
    </section>
  );
}

/** The latest news as a sideways card row; nothing is shown while there is none. */
async function LatestNews() {
  const language = languageFrom((await cookies()).get(LANG_COOKIE)?.value);
  const t = DICTIONARIES[language];
  const news = await publicNews().catch((error: unknown) => {
    logger().error("home_latest_news_failed", { error: String(error) });
    return [];
  });
  if (news.length === 0) return null;
  return (
    <div className="home-news">
      <section className="home-section past-events">
        <CardRail
          title={t.home.newsHeading}
          previous={t.home.scrollPrevious}
          next={t.home.scrollNext}
          action={
            <a className="card-rail__all" href="/news">
              {t.home.newsAll}
            </a>
          }
        >
          <NewsRailCards items={news.slice(0, 5)} t={t} />
          <RailMoreCard className="past-event" href="/news" label={t.home.exploreMore} />
        </CardRail>
      </section>
    </div>
  );
}

export default async function HomePage() {
  // the same chapters as the map page: a new PPI appears on the globe and gets its cards
  const [chapters, welcome] = await Promise.all([
    activeChapters().catch((error: unknown) => {
      logger().error("home_chapters_failed", { error: String(error) });
      return [];
    }),
    publicWelcome().catch((error: unknown) => {
      logger().error("home_welcome_failed", { error: String(error) });
      return null;
    }),
  ]);
  const codes = chapters.map((c) => c.countryCode);
  const flight = flightFor(codes);
  const steps = stepsFor(flight);
  return (
    <main className="universe universe--black">
      <Universe />
      <section className="home-flight" style={{ "--flight-steps": steps.length } as CSSProperties}>
        <div className="home-flight__stage">
          <Globe flight codes={codes} />
          <Localized
            render={(t) => (
              <>
                <div className="home-flight__hero home-hero">
                  <h1>
                    <span className="home-flight__hero-top">{t.home.heroTitleTop}</span>
                    <span className="home-flight__hero-bottom">{t.home.heroTitleBottom}</span>
                  </h1>
                </div>
                <SkipLink className="home-flight__skip" href="#sambutan">
                  {t.home.skip}
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 5v14m-6-6 6 6 6-6" />
                  </svg>
                </SkipLink>
                <div className="home-flight__route">
                  <ol className="home-flight__list">
                    {flight.map((stop) => (
                      <li key={stop.region} className="home-flight__stop" suppressHydrationWarning>
                        <span className="home-flight__region">{t.map.regions[stop.region]}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                {steps.map((step, i) => {
                  // shortcut: one card per country (its first chapter), upgrade when two chapters share a country
                  const chapter =
                    step.kind === "country" && chapters.find((c) => c.countryCode === step.code);
                  if (!chapter) return null;
                  return (
                    <div
                      key={step.code}
                      className="home-flight__cards"
                      data-step={i}
                      suppressHydrationWarning
                    >
                      <article className="home-flight__card home-flight__card--info">
                        <SlideContent chapter={chapter} t={t.home.slider} />
                      </article>
                      {chapter.scenery && (
                        // eslint-disable-next-line @next/next/no-img-element -- Storage serves sized WebP; dims come from the DB row
                        <img
                          className="home-flight__card home-flight__card--photo"
                          src={chapter.scenery.url}
                          width={chapter.scenery.width}
                          height={chapter.scenery.height}
                          alt=""
                          loading="lazy"
                        />
                      )}
                    </div>
                  );
                })}
              </>
            )}
          />
        </div>
      </section>
      <Localized
        render={(t) => (
          <section className="home-welcome" id="sambutan">
            <div className="home-welcome__inner holo" suppressHydrationWarning>
              <div className="home-welcome__photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- Storage serves sized WebP; the placeholder is used until the admin adds a photo */}
                <img
                  src={welcome?.photo?.url ?? "/home/welcome.svg"}
                  alt=""
                  aria-hidden="true"
                  width={welcome?.photo?.width ?? 600}
                  height={welcome?.photo?.height ?? 800}
                  loading="lazy"
                />
              </div>
              <div className="home-welcome__text">
                <h2>{t.home.welcomeHeading}</h2>
                <div className="home-welcome__quote">
                  {(welcome?.text || t.home.welcomeQuote).split("\n\n").map((paragraph) => (
                    <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                  ))}
                </div>
                <p className="home-welcome__name">{welcome?.name || t.home.welcomeName}</p>
              </div>
            </div>
          </section>
        )}
      />
      <Suspense fallback={<HomeEventsSkeleton />}>
        <PastEvents />
      </Suspense>
      <Suspense fallback={<HomeCardsSkeleton />}>
        <LatestNews />
      </Suspense>
      <Suspense fallback={<LinesSkeleton lines={1} />}>
        <SponsorStrip />
      </Suspense>
      <section className="home-blank" aria-hidden="true" />
      <Localized
        render={(t) => (
          <div className="ui-shell">
            <section className="site-notice holo" suppressHydrationWarning>
              <h2>{t.home.googleHeading}</h2>
              <p>{t.home.google}</p>
              <a href="/privacy">{t.home.googleMore}</a>
            </section>
          </div>
        )}
      />
    </main>
  );
}
