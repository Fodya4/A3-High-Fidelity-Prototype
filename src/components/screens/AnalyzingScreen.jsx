import { useEffect, useEffectEvent, useState } from "react";
import ProgressBar from "../shared/ProgressBar";
import { ENDING } from "../../lib/ending";
import "./AnalyzingScreen.css";

// The bar jumps between these values. Uneven gaps (fast, stall, jump) feel like real processing.
const CHECKPOINTS = [0, 0.12, 0.31, 0.38, 0.57, 0.74, 0.86, 0.97, 1];
const STEP_MS = 900; // time between checkpoints
const DONE_HOLD_MS = 2800; // how long the final message stays before the marketplace

const GRIM = ENDING === "grim";
const TURN_STEP = 4; // grim only: from this checkpoint (~57%) the screen starts turning

// Grim only: the "transfer log", one line revealed per checkpoint from the turn onwards.
// PLACEHOLDER wording: the group can rewrite these.
const TRANSFER_LOG = [
  { step: 4, text: "Facial image uploaded" },
  { step: 5, text: "Movement data packaged" },
  { step: 6, text: "Behavioural profile generated" },
  { step: 7, text: "Listing created on DataMarket" },
  { step: 8, text: "Transferred to 7 partners" },
];

function titleFor(step, done) {
  if (done) return "Information saved, analyzed, and transferred.";
  if (GRIM && step >= TURN_STEP) return "Analyzing your data...";
  return "Generating Your AI Image...";
}

// Screen 6: fake "generating" screen that turns out to be a data transfer.
function AnalyzingScreen({ onDone }) {
  const [step, setStep] = useState(0);
  const finish = useEffectEvent(() => onDone());
  const done = step === CHECKPOINTS.length - 1;
  const value = CHECKPOINTS[step];

  useEffect(() => {
    const timeoutId = setTimeout(
      () => (done ? finish() : setStep((current) => current + 1)),
      done ? DONE_HOLD_MS : STEP_MS
    );
    return () => clearTimeout(timeoutId);
  }, [step, done]);

  // Grim only: how far the screen has "turned", from 0 (normal) to 1 (fully dark).
  const turn = GRIM
    ? Math.max(0, (step - (TURN_STEP - 1)) / (CHECKPOINTS.length - TURN_STEP))
    : 0;

  const classes = ["screen", "analyzing"];
  if (GRIM) classes.push("analyzing--grim");
  if (GRIM && step >= TURN_STEP) classes.push("analyzing--turned");
  if (GRIM && done) classes.push("analyzing--done");

  return (
    <section className={classes.join(" ")}>
      {/* Grim only: a dark red shade that fades in as the screen turns */}
      {GRIM && (
        <div
          className="analyzing__shade"
          style={{ opacity: turn }}
          aria-hidden="true"
        />
      )}

      <h1 className="screen-title analyzing__title" aria-live="polite">
        {titleFor(step, done)}
      </h1>

      <div className="analyzing__progress">
        <ProgressBar value={value} label="Generating" />
        <span className="analyzing__percent countdown-number">
          {Math.round(value * 100)}%
        </span>
      </div>

      {GRIM && (
        <ol className="analyzing__log" aria-live="polite">
          {TRANSFER_LOG.filter((line) => line.step <= step).map((line) => (
            <li key={line.step}>{line.text}</li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default AnalyzingScreen;
