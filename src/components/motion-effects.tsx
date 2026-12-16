"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Pause, Play } from "lucide-react";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const subscribe = (callback: () => void) => {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const getReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;
const getServerSnapshot = () => false;

export function MotionEffects() {
  const pathname = usePathname();
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(
    subscribe,
    getReducedMotion,
    getServerSnapshot,
  );

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = paused || reduced ? "paused" : "active";
    if (paused || reduced || !window.IntersectionObserver) return;

    // Content is visible in server HTML. Only off-screen content is prepared
    // for a one-time reveal, so slow hydration never hides the first screen.
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".split-heading > *, .section-heading-row, .service-card, .approach-panel, .about-grid > *, .consultation-grid > *, .faq-grid > *, .final-inner, .about-story > *, .values-grid > div, .service-detail-grid > *, .service-next .container, .contact-aside, .empty-blog, .article-card, .article-body > *",
      ),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = "shown";
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0, rootMargin: "0px 0px -32px 0px" },
    );
    elements.forEach((element) => {
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      element.dataset.reveal = "pending";
      observer.observe(element);
    });

    return () => {
      observer.disconnect();
      elements.forEach((element) => delete element.dataset.reveal);
    };
  }, [pathname, paused, reduced]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const available =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        available > 0
          ? Math.min(1, Math.max(0, window.scrollY / available))
          : 0;
      document.documentElement.style.setProperty(
        "--scroll-progress",
        String(progress),
      );
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return (
    <>
      <div className="reading-progress" aria-hidden="true" />
      {!reduced && (
        <button
          className="motion-toggle"
          type="button"
          aria-pressed={paused}
          aria-label={paused ? "Resume animations" : "Pause animations"}
          title={paused ? "Resume animations" : "Pause animations"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <Play size={16} aria-hidden="true" />
          ) : (
            <Pause size={16} aria-hidden="true" />
          )}
          <span>{paused ? "Motion paused" : "Pause motion"}</span>
        </button>
      )}
    </>
  );
}
