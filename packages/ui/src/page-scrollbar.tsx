"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { scrollThumb } from "./scroll-thumb";

/**
 * The page's scrollbar as a thin handle floating over the content, so the page shows behind it on
 * every system (the browser's own column is hidden while this runs). Drag it to scroll; wheel,
 * keys, touch and screen readers keep using the browser's scrolling. Mount once per root layout.
 */
export function PageScrollbar() {
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const box = scrollThumb(root.scrollTop, root.scrollHeight, root.clientHeight);
      const el = thumb.current;
      if (!el) return;
      el.hidden = box === null;
      if (box) {
        el.style.height = `${box.size}px`;
        el.style.transform = `translateY(${box.offset}px)`;
      }
    };
    root.dataset["pageScrollbar"] = "";
    update();
    const resized = new ResizeObserver(update);
    resized.observe(document.body);
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      delete root.dataset["pageScrollbar"];
      resized.disconnect();
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const root = document.documentElement;
    const startY = event.clientY;
    const startTop = root.scrollTop;
    // pixels of page per pixel of handle travel
    const ratio =
      (root.scrollHeight - root.clientHeight) / (root.clientHeight - handle.offsetHeight);
    const move = (e: globalThis.PointerEvent) =>
      scrollTo({ top: startTop + (e.clientY - startY) * ratio, behavior: "instant" });
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.dataset["dragging"] = "false";
    };
    handle.setPointerCapture(event.pointerId);
    handle.dataset["dragging"] = "true";
    handle.addEventListener("pointermove", move);
    handle.addEventListener("lostpointercapture", stop, { once: true });
  };

  return (
    <div ref={thumb} className="ui-page-scrollbar" aria-hidden="true" hidden onPointerDown={drag} />
  );
}
