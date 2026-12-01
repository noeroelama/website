import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense, type CSSProperties } from "react";
import { AboutStory } from "@/components/scroll-motion";
import { groupOrgDocuments } from "@website/domain/organizations";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { activeChapters } from "@/server/chapters";
import { publicOrgDocuments } from "@/server/org-documents";
import { logger } from "@/server/session";

export const metadata: Metadata = { title: "Tentang kami · About us" };

/** "A—Accelerate Collaboration: text" → the letter, the slogan and the text. */
function splitMission(item: string) {
  const colon = item.indexOf(":");
  const lead = colon === -1 ? item : item.slice(0, colon);
  return {
    letter: lead.charAt(0),
    slogan: lead.slice(2).trim(),
    body: colon === -1 ? "" : item.slice(colon + 1).trim(),
  };
}

async function AboutContent() {
  const t = DICTIONARIES[languageFrom((await cookies()).get(LANG_COOKIE)?.value)];
  const [documents, chapters] = await Promise.all([
    publicOrgDocuments().catch((error: unknown) => {
      logger().error("about_statutes_failed", { error: String(error) });
      return [];
    }),
    activeChapters().catch((error: unknown) => {
      logger().error("about_chapters_failed", { error: String(error) });
      return [];
    }),
  ]);
  // the newest uploaded AD/ART PDF is shown on the page; an https-link document cannot be framed
  const statutes = groupOrgDocuments(documents).get("statutes")?.[0];
  const adArt = typeof statutes?.latest.size === "number" ? statutes.latest : null;
  const pad = (n: number) => String(n).padStart(2, "0");
  // a chapter without an uploaded logo is left out of the logo column
  const logos = chapters.flatMap(({ slug, name, logo }) => (logo ? [{ slug, name, logo }] : []));

  return (
    <>
      <AboutStory />

      <div className="site-about__story">
        <section className="site-about__hero">
          <div className="site-about__hero-glow" aria-hidden="true" />
          <p className="site-about__hero-word" aria-hidden="true" data-depth="-30">
            ASIANIA
          </p>
          <h1 className="site-about__title" data-depth="40">
            {t.about.title}
          </h1>
          <p className="site-about__cue">{t.about.scrollCue}</p>
        </section>

        <section className="site-about__profil">
          <div className="site-about__profil-side">
            <h2 className="site-about__eyebrow site-about__reveal">{t.about.profilHeading}</h2>
            {chapters.length > 0 ? (
              <p className="site-about__count site-about__reveal">
                <span className="site-about__count-number">{chapters.length}</span>
                <span className="site-about__count-label">{t.about.chaptersLabel}</span>
              </p>
            ) : null}
          </div>
          <div className="site-about__profil-text">
            {t.about.profilParagraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
        </section>

        {logos.length > 0 ? (
          <section className="site-about__countries">
            <div className="site-about__countries-side">
              <h2 className="site-about__countries-title">{t.about.countriesHeading}</h2>
              <p className="site-about__countries-region">{t.about.countriesRegion}</p>
            </div>
            <ul className="site-about__logos">
              {logos.map(({ slug, name, logo }, i) => (
                <li key={slug} style={{ "--row": Math.floor(i / 2) } as CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Storage thumbnail (WebP); dims come from the DB row */}
                  <img
                    src={logo.thumbUrl}
                    alt={name}
                    width={logo.width}
                    height={logo.height}
                    loading="lazy"
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="site-about__kolaborasi">
          <p className="site-about__outline" aria-hidden="true">
            KOLABORASI
          </p>
          <div className="site-about__track">
            <h2 className="site-about__track-title">{t.about.kolaborasiHeading}</h2>
            {t.about.kolaborasiParagraphs.map((paragraph, i) => (
              <article className="site-about__card" key={paragraph.slice(0, 24)}>
                <span className="site-about__card-number">{pad(i + 1)}</span>
                <p>{paragraph}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="site-about__vision">
          <h2 className="site-about__eyebrow">{t.about.visionHeading}</h2>
          <p className="site-about__vision-text">
            {t.about.visionDefault.split(" ").map((word, i) => (
              <span className="site-about__vision-word" key={`${word}-${i}`}>
                {word}{" "}
              </span>
            ))}
          </p>
        </section>

        <section className="site-about__mission">
          <h2 className="site-about__eyebrow">{t.about.missionHeading}</h2>
          <ul className="site-about__missions">
            {t.about.missionDefault.map((item, i, all) => {
              const { letter, slogan, body } = splitMission(item);
              return (
                <li key={item.slice(0, 24)}>
                  <span className="site-about__mission-letter" aria-hidden="true">
                    {letter}
                  </span>
                  <span className="site-about__mission-step">
                    {pad(i + 1)} / {pad(all.length)}
                  </span>
                  <strong>{slogan}</strong>
                  <span className="site-about__mission-body">{body}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="site-about__structure">
          <h2 className="site-about__eyebrow site-about__reveal">{t.about.structureHeading}</h2>
          <div className="site-about__chart">
            {/* eslint-disable-next-line @next/next/no-img-element -- organization chart asset, sized by CSS */}
            <img src="/organization.png" alt={t.about.structureHeading} loading="lazy" />
          </div>
        </section>

        <section className="site-about__history">
          <h2 className="site-about__eyebrow">{t.about.historyHeading}</h2>
          <ol className="site-about__periods">
            {t.about.history.map((period) => (
              <li className="site-about__period" key={period.image}>
                <figure className="site-about__period-shot">
                  <h3 className="site-about__period-year">{period.year}</h3>
                  {/* eslint-disable-next-line @next/next/no-img-element -- period picture, sized by CSS */}
                  <img src={period.image} alt="" width={1280} height={800} loading="lazy" />
                  <figcaption>{period.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ol>
        </section>

        {adArt ? (
          <section className="site-about__ad">
            <h2 className="site-about__heading">
              <span className="site-about__heading-top">{t.about.statutesHeading}</span>
              {t.about.statutesTitle}
            </h2>
            <div className="site-about__doc">
              <div className="site-about__doc-bar" aria-hidden="true">
                <i />
                <i />
                <i />
                {statutes?.title.replaceAll("/", "-")}.pdf
              </div>
              <iframe src={adArt.href} title={statutes?.title} loading="lazy" />
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}

export default function AboutPage() {
  return (
    <main className="site-event site-album site-about">
      <Suspense fallback={null}>
        <AboutContent />
      </Suspense>
    </main>
  );
}
