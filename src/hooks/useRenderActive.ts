import { useEffect, useRef, useState } from "react";

/**
 * Keeps WebGL rendering alive only while the element is near the viewport
 * and the tab is visible.
 */
export function useRenderActive<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "180px 0px", threshold: 0.01 },
    );
    observer.observe(element);

    const syncVisibility = () => setPageVisible(!document.hidden);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  return { ref, active: inView && pageVisible };
}
