import { PageHeroMotion } from "@/components/scroll-motion";

/** The About hero (dark, outline "ASIANIA", pinned title, pointer parallax) on top of another page; it holds the page's only h1. */
export function PageHero({ title, cue }: { title: string; cue: string }) {
  return (
    <div className="site-about__story site-about__story--hero">
      <PageHeroMotion />
      <section className="site-about__hero">
        <div className="site-about__hero-glow" aria-hidden="true" />
        <p className="site-about__hero-word" aria-hidden="true" data-depth="-30">
          ASIANIA
        </p>
        <h1 className="site-about__title" data-depth="40">
          {title}
        </h1>
        <p className="site-about__cue">{cue}</p>
      </section>
    </div>
  );
}
