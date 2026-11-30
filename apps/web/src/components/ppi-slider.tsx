import type { PublicChapter } from "@website/domain/organizations";
import { chapterSocialHrefs, SocialLinks } from "./social-links";

export interface PpiSliderStrings {
  readonly previous: string;
  readonly next: string;
  readonly chair: string;
  readonly email: string;
  readonly phone: string;
  readonly social: string;
}

/** One chapter's panel from the directory: name, description, contact person and contacts, links (the home globe's info card). */
export function SlideContent({ chapter, t }: { chapter: PublicChapter; t: PpiSliderStrings }) {
  const hrefs = chapterSocialHrefs(chapter);
  const hasSocials = Object.keys(hrefs).length > 0;
  return (
    <>
      <h2>{chapter.name}</h2>
      {chapter.description && <p className="ppi-slider__desc">{chapter.description}</p>}
      {Boolean(chapter.contactName || chapter.email || chapter.phone) && (
        <div className="ppi-slider__pic">
          {chapter.contactName && <strong>{chapter.contactName}</strong>}
          <span className="ppi-slider__pic-role">
            {chapter.role ?? t.chair} {chapter.name}
          </span>
          {chapter.email && (
            <span>
              {t.email}: {chapter.email}
            </span>
          )}
          {chapter.phone && (
            <span>
              {t.phone}: {chapter.phone}
            </span>
          )}
        </div>
      )}
      {hasSocials && (
        <>
          <p className="ppi-slider__social-label">{chapter.name}</p>
          <SocialLinks
            className="ppi-slider__social"
            label={`${t.social} ${chapter.name}`}
            hrefs={hrefs}
          />
        </>
      )}
    </>
  );
}
