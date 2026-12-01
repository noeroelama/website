/** Distance of the front picture when History pins, and the distance between two pictures in a row; a picture's size is 1 / its distance. */
export const HISTORY_START = 8.47;
export const HISTORY_GAP = 2.78;

export const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * One history picture seen from `z` away. `size` is its width as a share of the screen width, `centre` how far its middle is from the
 * middle of the screen (a picture sits about one width out), `opacity` how much of it shows (it fades in from the far end) and `gone` that
 * it is too far to see or its inner edge has passed the screen's edge, `rise` and `fall` how lit its year is. `zoom` makes everything bigger on narrow screens.
 * The numbers come from three frames of the reference site (screen 1915 px wide).
 */
export function historyCard(z: number, zoom = 1) {
  const size = z > 0 ? zoom / z : Infinity; // behind the camera it is as big as it can be
  return {
    size,
    centre: 0.98 * size,
    opacity: clamp((size - 0.105) / 0.055),
    gone: size < 0.09 || size >= 1.06,
    rise: clamp((size - 0.192) / 0.058), // its year lights up as it nears the front ...
    fall: clamp((0.667 - size) / 0.25), // ... and goes dim as it leaves
  };
}
