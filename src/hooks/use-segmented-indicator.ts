import { useCallback, useRef } from "react";

const ACTIVE_OPTION =
  '[aria-pressed="true"],[aria-selected="true"],[aria-current="page"]';

// Gives a .segmented control one highlight that slides behind its active
// option. Returned as a callback ref, so it also works when the control
// mounts later (for example, only on mobile).
export function useSegmentedIndicator<T extends HTMLElement>() {
  const teardown = useRef<(() => void) | null>(null);

  return useCallback((container: T | null) => {
    teardown.current?.();
    teardown.current = null;
    if (!container) return;

    const indicator = document.createElement("span");
    indicator.className = "segmented-indicator";
    indicator.setAttribute("aria-hidden", "true");
    container.prepend(indicator);
    container.dataset.indicator = "";

    const place = () => {
      const active = container.querySelector<HTMLElement>(ACTIVE_OPTION);
      indicator.style.opacity = active ? "1" : "0";
      if (!active) return;
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    place();
    // The slide starts only after the first placement, so mounting never animates.
    const frame = requestAnimationFrame(() => {
      container.dataset.ready = "";
    });

    const resize = new ResizeObserver(place);
    resize.observe(container);
    container.querySelectorAll("button, a").forEach((el) => resize.observe(el));
    const mutations = new MutationObserver(place);
    mutations.observe(container, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-pressed", "aria-selected", "aria-current"],
    });

    teardown.current = () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      indicator.remove();
      delete container.dataset.indicator;
      delete container.dataset.ready;
    };
  }, []);
}
