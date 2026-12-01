import { describe, expect, it } from "vitest";
import { DICTIONARIES, languageFrom, LANGUAGES } from "../../apps/web/src/i18n/dictionaries";

function leaves(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [prefix];
  if (Array.isArray(value)) return value.flatMap((item, i) => leaves(item, `${prefix}[${i}]`));
  return Object.entries(value as Record<string, unknown>).flatMap(([key, inner]) =>
    leaves(inner, prefix ? `${prefix}.${key}` : key),
  );
}
const at = (value: unknown, path: string): unknown =>
  path
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], value);

describe("public site language (ID / EN)", () => {
  it("English is the default; only a valid cookie value switches to Indonesian", () => {
    expect(LANGUAGES).toEqual(["id", "en"]);
    expect(languageFrom(undefined)).toBe("en");
    expect(languageFrom("en")).toBe("en");
    expect(languageFrom("id")).toBe("id");
    expect(languageFrom("fr")).toBe("en");
    expect(languageFrom("ID")).toBe("en");
  });

  it("both dictionaries have exactly the same keys, and no text is empty", () => {
    const id = leaves(DICTIONARIES.id).sort();
    const en = leaves(DICTIONARIES.en).sort();
    expect(en).toEqual(id);
    for (const path of id) {
      expect(at(DICTIONARIES.id, path), `id ${path}`).toMatch(/\S/);
      expect(at(DICTIONARIES.en, path), `en ${path}`).toMatch(/\S/);
    }
  });

  it("the design's headings, footer and buttons are translated, not English in both", () => {
    const translated = [
      "footer.explore",
      "footer.services",
      "footer.community",
      "footer.rights",
      "footer.terms",
      "footer.privacy",
      "home.skip",
      "home.eventsHeading",
      "home.newsHeading",
      "home.eventsReadMore",
      "home.scrollPrevious",
      "home.scrollNext",
      "home.exploreMore",
      "home.recruitmentHeading",
      "home.recruitmentText",
      "home.recruitmentRegister",
      "pages.news",
      "pages.events",
      "pages.gallery",
      "news.backToArticles",
      "news.recentNews",
      "news.tagline",
      "events.region",
      "events.tagline",
      "events.about",
      "events.speakers",
      "events.schedule",
      "events.sponsors",
      "events.register",
      "gallery.tagline",
      "gallery.viewAlbum",
      "gallery.brief",
      "map.title",
      "map.tagline",
      "map.list",
      "map.detail.phone",
      "map.regions.oceania",
      "map.regions.others",
      "home.slider.chair",
      "home.slider.phone",
    ];
    for (const path of translated) {
      expect(at(DICTIONARIES.id, path), path).not.toBe(at(DICTIONARIES.en, path));
    }
  });
});

describe("legal pages (terms and privacy)", () => {
  const pages = (lang: "id" | "en") => [DICTIONARIES[lang].terms, DICTIONARIES[lang].privacy];
  const text = (page: { intro: string; sections: readonly { paragraphs: readonly string[] }[] }) =>
    [page.intro, ...page.sections.flatMap((s) => s.paragraphs)].join("\n");

  it("every section has a unique heading and unique paragraph openings (React keys)", () => {
    for (const lang of LANGUAGES) {
      for (const page of pages(lang)) {
        const headings = page.sections.map((s) => s.heading);
        expect(new Set(headings).size, `${lang} ${page.title}`).toBe(headings.length);
        for (const section of page.sections) {
          const keys = section.paragraphs.map((p) => p.slice(0, 40));
          expect(new Set(keys).size, `${lang} ${section.heading}`).toBe(keys.length);
        }
      }
    }
  });

  it("the privacy policy names every service that receives personal data", () => {
    for (const lang of LANGUAGES) {
      const privacy = text(DICTIONARIES[lang].privacy);
      for (const name of [
        "27",
        "DomaiNesia",
        "Google",
        "reCAPTCHA",
        "Resend",
        "WhatsApp",
        "Zoom",
        "Anthropic",
        "12",
      ]) {
        expect(privacy, `${lang} privacy mentions ${name}`).toContain(name);
      }
    }
  });

  it("the terms cover the member services the website offers", () => {
    for (const lang of LANGUAGES) {
      const terms = text(DICTIONARIES[lang].terms).toLowerCase();
      for (const word of lang === "id"
        ? ["acara", "donasi", "pendaftaran pengurus", "buletin", "peminjaman", "verifikasi"]
        : ["event", "donation", "recruitment", "newsletter", "loan", "verification"]) {
        expect(terms, `${lang} terms mention ${word}`).toContain(word);
      }
    }
  });
});

describe("About history periods", () => {
  it("lists at least two periods; year and picture are the same in both languages", () => {
    const [id, en] = LANGUAGES.map((lang) => DICTIONARIES[lang].about.history);
    expect(id?.length).toBeGreaterThanOrEqual(2);
    expect(en?.map(({ year, image }) => ({ year, image }))).toEqual(
      id?.map(({ year, image }) => ({ year, image })),
    );
  });

  it("every period has its own picture (React key)", () => {
    for (const lang of LANGUAGES) {
      const images = DICTIONARIES[lang].about.history.map((period) => period.image);
      expect(new Set(images).size, lang).toBe(images.length);
    }
  });
});

describe("About PPI Country section", () => {
  it("has a title and a region line in both languages", () => {
    for (const lang of LANGUAGES) {
      const { countriesHeading, countriesRegion } = DICTIONARIES[lang].about;
      expect(countriesHeading, lang).toBeTruthy();
      expect(countriesRegion, lang).toBeTruthy();
    }
  });
});
