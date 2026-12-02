import { useEffect, useState } from "react";
import "./GameWidgets.css";

// Screen 4: a bar that drains (pink → teal) over the memorise time.
// Given a new key each round, so the animation restarts.
export function MemoriseTimer({ durationMs }) {
  return (
    <div
      className="memorise-timer"
      role="timer"
      aria-label="Time left to memorize"
    >
      <div
        className="memorise-timer__fill"
        style={{ animationDuration: `${durationMs}ms` }}
      />
    </div>
  );
}

// Screen 5: a ring that drains over durationMs, with content (the seconds) in the middle.
// Without durationMs it stays full: used for round results.
// tone: 'teal' (counting down), 'passed' (green) or 'failed' (red).
export function TimerRing({ durationMs, tone = "teal", children }) {
  const running = Boolean(durationMs);
  return (
    <div className={`timer-ring timer-ring--${tone}`}>
      <svg className="timer-ring__svg" viewBox="0 0 120 120" aria-hidden="true">
        <circle className="timer-ring__track" cx="60" cy="60" r="52" />
        {/* pathLength="100" lets the CSS treat the circle's length as 100 units */}
        <circle
          className={`timer-ring__progress ${
            running ? "timer-ring__progress--running" : ""
          }`}
          cx="60"
          cy="60"
          r="52"
          pathLength="100"
          style={running ? { animationDuration: `${durationMs}ms` } : undefined}
        />
      </svg>
      <span className="timer-ring__label countdown-number">{children}</span>
    </div>
  );
}

// Screen 5: one bar per movement in the round: correct, incorrect, current or upcoming.
export function ResultBars({ sequence, results, phase }) {
  return (
    <ol className="result-bars">
      {sequence.map((_, index) => {
        let state = "pending";
        let label = `Move ${index + 1}`;

        if (index < results.length) {
          state = results[index] ? "correct" : "incorrect";
          label = results[index] ? "Correct!" : "Incorrect!";
        } else if (index === results.length && phase === "perform") {
          state = "current";
          label = "Now";
        }

        return (
          <li
            key={index}
            className={`result-bars__item result-bars__item--${state}`}
          >
            <span className="result-bars__bar" />
            <span className="result-bars__label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

// A "Correct!" / "Incorrect!" badge that pops over the camera for a second.
// Given a new key for every result, so each one mounts fresh and plays its animation.
export function ResultFlash({ correct }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeoutId = setTimeout(() => setVisible(false), 1100);
    return () => clearTimeout(timeoutId);
  }, []);

  if (!visible) return null;
  return (
    <p
      className={`result-flash result-flash--${
        correct ? "correct" : "incorrect"
      }`}
      role="status"
    >
      {correct ? "Correct!" : "Incorrect!"}
    </p>
  );
}
