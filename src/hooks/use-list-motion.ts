import { useLayoutEffect, useRef } from "react";

// Same values as --duration-enter and --ease-enter in styles.css: the Web
// Animations API does not read custom properties.
const TIMING = { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" };

type Place = { left: number; top: number };

/**
 * Slides the `[data-motion-id]` items of a list from their previous place when
 * the order changes, and fades in the ones that arrive. The returned ref goes on
 * a positioned ancestor of the items. Layout offsets ignore running transforms,
 * so an animation in progress continues from where the item is.
 */
export function useListMotion<T extends HTMLElement>() {
  const container = useRef<T>(null);
  const places = useRef<Map<string, Place> | null>(null);
  const width = useRef(0);

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) {
      places.current = null;
      return;
    }
    const previous = places.current;
    const resized = width.current !== element.offsetWidth;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, Place>();
    for (const item of element.querySelectorAll<HTMLElement>(
      "[data-motion-id]",
    )) {
      if (item.offsetParent === null) continue;
      const id = item.dataset.motionId!;
      const place = { left: item.offsetLeft, top: item.offsetTop };
      next.set(id, place);
      if (!previous || resized || still) continue;
      const before = previous.get(id);
      if (!before) {
        item.animate(
          { opacity: [0, 1], transform: ["translateY(4px)", "none"] },
          TIMING,
        );
        continue;
      }
      if (before.left === place.left && before.top === place.top) continue;
      const running = new DOMMatrix(getComputedStyle(item).transform);
      const x = before.left - place.left + running.m41;
      const y = before.top - place.top + running.m42;
      for (const animation of item.getAnimations())
        if (!(animation instanceof CSSTransition)) animation.cancel();
      item.animate(
        { transform: [`translate(${x}px, ${y}px)`, "none"] },
        TIMING,
      );
    }
    places.current = next;
    width.current = element.offsetWidth;
  });

  return container;
}

/** Index of the item whose upper half, or anything above it, holds `clientY`. */
export function insertionIndex(items: HTMLElement[], clientY: number) {
  const origin = items[0]?.offsetParent?.getBoundingClientRect().top ?? 0;
  const at = items.findIndex(
    (item) => clientY < origin + item.offsetTop + item.offsetHeight / 2,
  );
  return at === -1 ? items.length : at;
}
