export const UNIVERSITIES_PER_PAGE = 25;

/** One page of the university directory: `size` universities, in country order; a country that straddles a page break appears on both pages. */
export function pageOfUniversities<E, C extends { readonly campuses: readonly E[] }>(
  countries: readonly C[],
  requested: number,
  size = UNIVERSITIES_PER_PAGE,
) {
  const total = countries.reduce((n, c) => n + c.campuses.length, 0);
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, Math.trunc(requested) || 1), pages);
  let skip = (page - 1) * size;
  let room = size;
  const visible = countries.flatMap((c) => {
    const campuses = c.campuses.slice(skip, skip + room);
    skip = Math.max(0, skip - c.campuses.length);
    room -= campuses.length;
    return campuses.length > 0 ? [{ ...c, campuses, total: c.campuses.length }] : [];
  });
  return { visible, total, pages, page };
}
