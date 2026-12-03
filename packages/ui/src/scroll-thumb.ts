const MIN_SIZE = 32;

/**
 * Length and position (px) of the page scrollbar's handle: as long as the share of the page in
 * view (at least 32 px to grab), null when the page fits in the window.
 */
export function scrollThumb(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
): { size: number; offset: number } | null {
  const scrollable = scrollHeight - clientHeight;
  if (scrollable < 1) return null;
  const size = Math.max(MIN_SIZE, (clientHeight * clientHeight) / scrollHeight);
  return { size, offset: (scrollTop / scrollable) * (clientHeight - size) };
}
