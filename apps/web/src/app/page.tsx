import { cookies } from "next/headers";
import { Suspense } from "react";
import { CardRail, RailMoreCard } from "@/components/card-rail";
import { PastEventCards } from "@/components/event-cards";
import { NewsRailCards } from "@/components/news-cards";
import { NewsletterField } from "@/components/newsletter-field";
import { PpiSlider } from "@/components/ppi-slider";
import { HeroParallax } from "@/components/scroll-motion";
import { Universe } from "@/components/universe";
import { HomeCardsSkeleton, HomeEventsSkeleton, LinesSkeleton } from "@/components/site-skeleton";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { Localized } from "@/i18n/localized";
import { homeEvents } from "@/lib/event-query";
import { publicEvents } from "@/server/events";
import { publicNews } from "@/server/news";
import { publicSponsors } from "@/server/sponsors";
import { logger } from "@/server/session";

/** The sponsors of the active period, from the directory; nothing is shown while there are none. */
async function SponsorStrip() {
  const language = languageFrom((await cookies()).get(LANG_COOKIE)?.value);
  const { sponsors } = await publicSponsors().catch((error: unknown) => {
    logger().error("home_sponsors_failed", { error: String(error) });
    return { sponsors: [] };
  });
  if (sponsors.length === 0) return null;
  return (
    <section className="home-logos" aria-label={DICTIONARIES[language].home.sponsorLabel}>
      <ol className="home-logos__list">
        {sponsors.map((s) => (
          <li key={s.id} className="home-logos__item">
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
        ))}
      </ol>
    </section>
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

export default function HomePage() {
  return (
    <main className="universe">
      <Universe />
      <HeroParallax />
      <Localized
        render={(t) => (
          <section className="home-hero">
            <div className="universe-hud" aria-hidden="true">
              <span className="universe-hud__ring" />
              <span className="universe-hud__ring universe-hud__ring--outer" />
              <span className="universe-hud__panel universe-hud__panel--a" />
              <span className="universe-hud__panel universe-hud__panel--b" />
              <span className="universe-hud__panel universe-hud__panel--c" />
              <span className="universe-hud__cue" />
            </div>
            <h1>{t.home.heroTitle}</h1>
            <p>{t.home.heroSubtitle}</p>
            <a href="/about">{t.home.heroCta}</a>
          </section>
        )}
      />
      <Localized
        render={(t) => (
          <section className="home-welcome">
            <div className="home-welcome__inner holo">
              <div className="home-welcome__photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- anonymous placeholder until the real photo exists */}
                <img
                  src="/home/welcome.svg"
                  alt=""
                  aria-hidden="true"
                  width={600}
                  height={800}
                  loading="lazy"
                />
              </div>
              <div className="home-welcome__text">
                <h2>{t.home.welcomeHeading}</h2>
                <div className="home-welcome__quote">
                  {t.home.welcomeQuote.split("\n\n").map((paragraph) => (
                    <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                  ))}
                </div>
                <p className="home-welcome__name">{t.home.welcomeName}</p>
              </div>
            </div>
          </section>
        )}
      />
      <Localized
        render={(t) => (
          <div className="ui-shell holo">
            <p>{t.home.tagline}</p>
            <section>
              <h2>{t.home.purposeHeading}</h2>
              <p>{t.home.purpose}</p>
            </section>
            <section>
              <h2>{t.newsletter.label}</h2>
              <NewsletterField t={t.newsletter} />
            </section>
          </div>
        )}
      />
      <Suspense fallback={<HomeEventsSkeleton />}>
        <PastEvents />
      </Suspense>
      <Suspense fallback={<HomeCardsSkeleton />}>
        <LatestNews />
      </Suspense>
      <section className="home-blank" aria-hidden="true" />
      <Suspense fallback={<LinesSkeleton lines={1} />}>
        <SponsorStrip />
      </Suspense>
      <Localized render={(t) => <PpiSlider t={t.home.slider} />} />
      <Localized
        render={(t) => (
          <div className="ui-shell">
            <section className="site-notice holo">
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
