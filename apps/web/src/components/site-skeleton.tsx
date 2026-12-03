// Placeholders for <Suspense fallback> while a page's list loads. They reuse the real
// card/section classes so the page does not jump when the data arrives.
const Block = ({ className }: { className: string }) => (
  <div className={`site-skeleton ${className}`} />
);

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Filter bar (optional) and a grid of cards: events, news and gallery lists. */
export function CardsSkeleton({ count = 6, bar = false }: { count?: number; bar?: boolean }) {
  return (
    <div aria-hidden="true">
      {bar && <Block className="site-skeleton--bar" />}
      <ul className="site-cards">
        {range(count).map((i) => (
          <li key={i} className="site-card">
            <Block className="site-skeleton--image" />
            <Block className="site-skeleton--line site-skeleton--short" />
            <Block className="site-skeleton--line" />
            <Block className="site-skeleton--line" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Heading and a row of tall cards: the past events on the home page. */
export function HomeCardsSkeleton() {
  return (
    <section className="home-section past-events" aria-hidden="true">
      <Block className="site-skeleton--heading" />
      <ul className="card-rail__track">
        {range(3).map((i) => (
          <li key={i} className="past-event site-skeleton" />
        ))}
      </ul>
    </section>
  );
}

/** Heading and two wide cards: the events row on the home page. */
export function HomeEventsSkeleton() {
  return (
    <section className="home-events" aria-hidden="true">
      <div className="home-events__inner">
        <Block className="site-skeleton--heading" />
        <ul className="card-rail__track">
          {range(2).map((i) => (
            <li key={i} className="event-wide site-skeleton" />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The welcome on the home page: photo, heading and the quote. */
export function WelcomeSkeleton() {
  return (
    <section className="home-welcome" aria-hidden="true">
      <div className="home-welcome__inner holo">
        <Block className="home-welcome__photo" />
        <div className="home-welcome__text">
          <Block className="site-skeleton--heading" />
          <LinesSkeleton lines={5} />
          <Block className="site-skeleton--line site-skeleton--short" />
        </div>
      </div>
    </section>
  );
}

/** Plain rows: highlights and the chapter list. */
export function LinesSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div aria-hidden="true">
      {range(lines).map((i) => (
        <Block key={i} className="site-skeleton--line" />
      ))}
    </div>
  );
}
