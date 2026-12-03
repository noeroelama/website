/**
 * Where the universe's core (the white dots at the middle of the galaxy) is on screen (viewport px), written by components/universe.tsx
 * every frame; the home globe (components/globe.tsx) shrinks onto it and writes back how far it got, and
 * how visible the whole universe is (`universe`, 0…1: hidden, only the globe shows, until the globe reaches
 * the end of the regions).
 */
export const satellite = { x: 0, y: 0, on: false, handoff: 0, universe: 1 };
