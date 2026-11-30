/** A wheel step in pixels: browsers report pixels, lines (Firefox) or whole pages. */
export function wheelPixels(delta: number, deltaMode: number, pageHeight: number): number {
  if (deltaMode === 1) return delta * 16;
  if (deltaMode === 2) return delta * pageHeight;
  return delta;
}

export interface ScrollBox {
  readonly overflowY: string;
  readonly scrollTop: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
}

/**
 * True when a scrolling box under the pointer (innermost first: a list, menu or popup) can still
 * move in the wheel's direction; the wheel then stays native and the page does not move.
 */
export function scrollsInside(boxes: readonly ScrollBox[], delta: number): boolean {
  return boxes.some(
    (box) =>
      (box.overflowY === "auto" || box.overflowY === "scroll") &&
      box.scrollHeight > box.clientHeight &&
      (delta < 0 ? box.scrollTop > 0 : box.scrollTop + box.clientHeight < box.scrollHeight - 1),
  );
}
