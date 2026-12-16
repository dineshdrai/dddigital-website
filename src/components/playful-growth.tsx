"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { Sparkles } from "lucide-react";

const messages = [
  "Small steps. Fresh ideas.",
  "A little clarity goes a long way.",
  "Your next idea starts with a conversation.",
];
const particles = [
  [-74, -48, -28],
  [-45, -88, 40],
  [0, -105, 70],
  [46, -84, -45],
  [80, -42, 25],
  [58, 12, 80],
  [-26, 20, -60],
  [-82, 2, 35],
];

export function PlayfulGrowth({ children }: { children: React.ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [spark, setSpark] = useState(0);

  useEffect(() => () => window.cancelAnimationFrame(frame.current), []);

  function resetTilt() {
    window.cancelAnimationFrame(frame.current);
    stage.current?.style.setProperty("--tilt-x", "0deg");
    stage.current?.style.setProperty("--tilt-y", "0deg");
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType !== "mouse" ||
      document.documentElement.dataset.motion !== "active"
    )
      return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 5;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * -5;
    window.cancelAnimationFrame(frame.current);
    frame.current = window.requestAnimationFrame(() => {
      stage.current?.style.setProperty("--tilt-x", `${y}deg`);
      stage.current?.style.setProperty("--tilt-y", `${x}deg`);
    });
  }

  return (
    <div className="growth-playground">
      <div
        className="growth-stage"
        ref={stage}
        onPointerMove={tilt}
        onPointerLeave={resetTilt}
      >
        <span className="idea-sticker" aria-hidden="true">
          Small steps.
          <br />
          Big ideas.
        </span>
        {children}
        <svg
          className="doodle-loop"
          viewBox="0 0 70 80"
          fill="none"
          aria-hidden="true"
        >
          <path d="M12 6C51-1 66 24 50 35C37 45 28 20 42 21C68 23 50 69 17 70M17 70l8-10M17 70l13 3" />
        </svg>
      </div>
      <div className="spark-control">
        <button
          className="spark-button"
          type="button"
          onClick={() => setSpark((value) => value + 1)}
        >
          <Sparkles size={17} aria-hidden="true" />
          Try a little spark
          {spark > 0 && (
            <span key={spark} className="spark-burst" aria-hidden="true">
              {particles.map(([x, y, turn], index) => (
                <span
                  key={index}
                  className={`spark-particle particle-${index % 3}`}
                  style={
                    {
                      "--spark-x": `${x}px`,
                      "--spark-y": `${y}px`,
                      "--spark-turn": `${turn}deg`,
                    } as CSSProperties
                  }
                />
              ))}
            </span>
          )}
        </button>
        <span
          className="spark-message"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {spark
            ? messages[(spark - 1) % messages.length]
            : "Good ideas start somewhere."}
        </span>
      </div>
    </div>
  );
}
