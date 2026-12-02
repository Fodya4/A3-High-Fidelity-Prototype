import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useCamera } from "../../hooks/useCamera";
import { useBodyPose } from "../../hooks/useBodyPose";
import { useMovementDetector } from "../../hooks/useMovementDetector";
import {
  useSequenceGame,
  TIMING,
  memoriseDuration,
} from "../../hooks/useSequenceGame";
import { useFaceInFrame } from "../../hooks/useFaceInFrame";
import { usePositionCheck } from "../../hooks/usePositionCheck";
import PoseOverlay from "../camera/PoseOverlay";
import FaceGuide from "../camera/FaceGuide";
import PositionIllustration from "../game/PositionIllustration";
import MovementIcon from "../game/MovementIcon";
import {
  MemoriseTimer,
  TimerRing,
  ResultBars,
  ResultFlash,
} from "../game/GameWidgets";
import { MOVEMENT_VISUALS } from "../game/movementVisuals";
import { MOVEMENTS } from "../../logic/movements";
import { TOTAL_ROUNDS } from "../../logic/sequenceGame";
import { capturePortrait } from "../../lib/capturePortrait";
import { playSound } from "../../lib/sounds";
import "./MovementGame.css";

const LABELS = Object.fromEntries(
  MOVEMENTS.map((movement) => [movement.id, movement.label])
);

const TITLES = {
  instructions: "Instructions",
  position: "Get Into Position",
  memorise: "Memorize The Sequence!",
  perform: "Do The Sequence!",
};

// Live guidance on the "Get Into Position" screen, one per checkPosition result.
const POSITION_MESSAGES = {
  "not-visible": "Step into the frame",
  "too-close": "Step back a little",
  "too-far": "Come a bit closer",
  stretch: "Now stretch your arms out wide",
  "in-pose": "Hold it…",
  passed: "Perfect! Stay right here",
};

// Captions for candid photos, by what the visitor was doing at the time.
const PHASE_ACTIVITY = {
  show: "Memorising the sequence",
  countdown: "Waiting for the countdown",
  perform: "Between movements",
  feedback: "Reviewing round results",
};

const MOVE_SECONDS = Math.round(TIMING.moveTimeoutMs / 1000); // per-movement countdown
const COUNTDOWN_MS = TIMING.countdownFrom * 1000 + TIMING.goMs;
const FINISH_DELAY_MS = 2500; // pause on "processing" before handing off to the next screen
const SNAPSHOT_MAX_WIDTH = 360; // in-game photos are smaller than the thumbnail
const POSITION_TO_GAME_MS = 2000; // pause on "Perfect!" before the game starts

// Candid photos: up to CANDID_MAX, each a random 4–9 seconds after the last.
const CANDID_MAX = 8;
const CANDID_MIN_GAP_MS = 4000;
const CANDID_MAX_GAP_MS = 9000;

// Which screen layout to show.
//   stage: 'instructions' (Screen 3) → 'position' (trial) → 'game'
//   during the game, the game phase decides: memorise (Screen 4) or perform (Screen 5)
function layoutFor(stage, phase) {
  if (stage === "instructions") return "instructions";
  if (stage === "position") return "position";
  if (phase === "show") return "memorise";
  return "perform";
}

// Milliseconds since Start, as a surveillance-style "mm:ss" timecode.
function formatTimecode(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

// Screen 3: just what's needed right now. Game rules come on the next screen.
function InstructionsPanel() {
  return (
    <div className="panel panel--accent game__instructions">
      <p className="game__lead">
        Welcome to <strong>Complete the Sequence</strong>, a movement game where
        your moves generate a personalized image.
      </p>
      <ol className="game__steps">
        <li>Stand in front of the camera.</li>
        <li>Fit your face inside the outline.</li>
        <li>
          When the outline turns green, press <strong>Start</strong>.
        </li>
      </ol>
    </div>
  );
}

// Trial screen: how far back to stand, then the game rules in three short lines.
function PositionPanel() {
  return (
    <div className="panel panel--accent game__instructions game__position">
      <PositionIllustration />
      <ol className="game__steps">
        <li>Step back until your arms fit on screen.</li>
        <li>Stretch your arms out wide and hold.</li>
        <li>When the bar fills up, the game begins!</li>
      </ol>
      <div className="game__rules">
        <h2 className="game__rules-title">How to play</h2>
        <ul>
          <li>Memorize the moves.</li>
          <li>Do them in order.</li>
          <li>Hold each move until it registers.</li>
        </ul>
      </div>
    </div>
  );
}

// Screen 4: the round's movements as numbered neon tiles, plus the memorise timer.
function MemorisePanel({ sequence, round }) {
  return (
    <>
      <div className="panel game__memorise">
        <ol className="game__diagrams">
          {sequence.map((id, index) => (
            <li key={index} className="game__diagram">
              <span className="game__diagram-number">{index + 1}</span>
              <MovementIcon id={id} />
              <p className="game__diagram-label">
                {MOVEMENT_VISUALS[id].short}
              </p>
            </li>
          ))}
        </ol>
      </div>
      {/* key: a fresh timer (and animation) every round */}
      <MemoriseTimer
        key={round}
        durationMs={memoriseDuration(sequence.length)}
      />
    </>
  );
}

// Counts down whole seconds from `from`, then shows endLabel.
// Given a new `key` each time it should restart, so it always starts fresh.
function SecondsCountdown({ from, endLabel }) {
  const [count, setCount] = useState(from);

  useEffect(() => {
    if (count <= 0) return;
    const timeoutId = setTimeout(() => setCount((value) => value - 1), 1000);
    return () => clearTimeout(timeoutId);
  }, [count]);

  return count > 0 ? count : endLabel;
}

// Screen 5's right-hand side: what to do now, the timer ring, and a short note.
function PerformPanel({ state, inFrame }) {
  const { phase, round, progress, sequence, results, passed } = state;

  let label = "";
  let ring = null;
  let note = "";

  if (phase === "countdown") {
    label = "Get ready";
    ring = (
      <TimerRing key={`countdown-${round}`} durationMs={COUNTDOWN_MS}>
        <SecondsCountdown from={TIMING.countdownFrom} endLabel="Go!" />
      </TimerRing>
    );
  }

  if (phase === "perform") {
    label = `Do Movement ${results.length + 1}`;
    // New key per movement, so the ring and the seconds restart after every attempt.
    ring = (
      <TimerRing
        key={`move-${round}-${progress}`}
        durationMs={TIMING.moveTimeoutMs}
      >
        <SecondsCountdown from={MOVE_SECONDS} endLabel="0" />
      </TimerRing>
    );
    if (!inFrame) note = "Step into frame";
  }

  if (phase === "feedback") {
    const correctCount = results.filter(Boolean).length;
    label = `Round ${round} complete`;
    ring = (
      <TimerRing
        tone={passed ? "passed" : "failed"}
      >{`${correctCount}/${sequence.length}`}</TimerRing>
    );
    // Spells out the rule, so visitors understand why the next round is longer or not.
    note = passed
      ? "Perfect round! The next round adds a move."
      : "Next round: same length, new moves.";
  }

  if (phase === "finished") {
    label = "Sequence complete";
    ring = <TimerRing tone="passed">✓</TimerRing>;
    note = "Processing your results…";
  }

  return (
    <div className="game__perform">
      <p className="game__round">
        Round {round} of {TOTAL_ROUNDS}
      </p>
      <p className="game__perform-label">{label}</p>
      {ring}
      <p className="game__status" aria-live="polite">
        {note}
      </p>
    </div>
  );
}

function MovementGame({ onComplete }) {
  const { videoRef, status: cameraStatus, error: cameraError } = useCamera();
  const {
    posesRef,
    connections,
    status: poseStatus,
    error: poseError,
  } = useBodyPose(videoRef, { enabled: cameraStatus === "ready" });
  const game = useSequenceGame();
  const { phase, round, sequence, results } = game.state;

  // Where the visitor is before the game itself: 'instructions' → 'position' → 'game'.
  const [stage, setStage] = useState("instructions");

  const ready = poseStatus === "detecting";
  // Face check only runs on the instructions screen.
  const faceReady = useFaceInFrame(posesRef, videoRef, {
    enabled: ready && stage === "instructions",
  });
  // Position check only runs on the trial screen.
  const { status: positionStatus, holdProgress } = usePositionCheck(
    posesRef,
    videoRef,
    {
      enabled: ready && stage === "position",
    }
  );

  // Photos are held in refs: the game screen never displays them.
  const portraitRef = useRef(null); // the thumbnail, taken at Start
  const snapshotsRef = useRef([]); // movement shots + candid shots, in time order
  const capturePlanRef = useRef(null); // which movement triggers this round's movement shot
  const startedAtRef = useRef(0); // when Start was pressed, for timecodes

  // Takes one in-game photo and records what the visitor was doing.
  // details: { kind: 'movement' | 'candid', correct?: boolean } — used by the price receipt.
  function takeSnapshot(activity, details) {
    const src = capturePortrait(videoRef.current, {
      maxWidth: SNAPSHOT_MAX_WIDTH,
    });
    if (!src) return;
    snapshotsRef.current.push({
      src,
      round,
      activity,
      time: formatTimecode(performance.now() - startedAtRef.current),
      ...details,
    });
  }

  // Sound for every result: correct, or incorrect (wrong move or time-out).
  // results is a new array after every attempt, and resets to [] each round (skipped).
  useEffect(() => {
    if (results.length === 0) return;
    playSound(results.at(-1) ? "correct" : "incorrect");
  }, [results]);

  // At the start of each perform phase, secretly pick one movement to photograph.
  useEffect(() => {
    if (phase !== "perform") return;
    capturePlanRef.current = {
      round,
      index: Math.floor(Math.random() * sequence.length),
    };
  }, [phase, round, sequence.length]);

  // Candid photos at random moments throughout the game, whatever the visitor is doing.
  // useEffectEvent: the timer always sees the latest phase and round without restarting.
  const takeCandid = useEffectEvent(() =>
    takeSnapshot(PHASE_ACTIVITY[phase] ?? "In session", { kind: "candid" })
  );
  const playing = phase !== "idle" && phase !== "finished";

  useEffect(() => {
    if (!playing) return;
    let timeoutId;
    let taken = 0;

    function scheduleNext() {
      const gap =
        CANDID_MIN_GAP_MS +
        Math.random() * (CANDID_MAX_GAP_MS - CANDID_MIN_GAP_MS);
      timeoutId = setTimeout(() => {
        takeCandid();
        taken += 1;
        if (taken < CANDID_MAX) scheduleNext();
      }, gap);
    }

    scheduleNext();
    return () => clearTimeout(timeoutId);
  }, [playing]);

  // Called by the detector for every confirmed movement.
  function handleMovement(id) {
    const plan = capturePlanRef.current;
    // results.length is the number of the attempt happening right now (0-based).
    if (plan && plan.round === round && plan.index === results.length) {
      const expected = sequence[results.length];
      takeSnapshot(LABELS[id], { kind: "movement", correct: id === expected });
    }
    game.reportMovement(id);
  }

  const detector = useMovementDetector(posesRef, {
    enabled: phase === "perform",
    onMovement: handleMovement,
  });

  // Start on the instructions screen: take the portrait, then move to the trial.
  function handleStart() {
    if (!faceReady) return; // safety: never capture without a face in frame
    portraitRef.current = capturePortrait(videoRef.current);
    snapshotsRef.current = [];
    startedAtRef.current = performance.now();
    setStage("position");
  }

  // Once they've passed the position check, pause on "Perfect!", then start the game.
  const beginGame = useEffectEvent(() => {
    setStage("game");
    game.start();
  });
  const positionPassed = stage === "position" && positionStatus === "passed";

  useEffect(() => {
    if (!positionPassed) return;
    const timeoutId = setTimeout(beginGame, POSITION_TO_GAME_MS);
    return () => clearTimeout(timeoutId);
  }, [positionPassed]);

  // When the game finishes, wait briefly, then hand everything to App.
  const finish = useEffectEvent(() => {
    onComplete({
      portrait: portraitRef.current,
      snapshots: snapshotsRef.current,
      history: game.state.history,
    });
  });
  const finished = phase === "finished";

  useEffect(() => {
    if (!finished) return;
    const timeoutId = setTimeout(finish, FINISH_DELAY_MS);
    return () => clearTimeout(timeoutId);
  }, [finished]);

  const layout = layoutFor(stage, phase);
  const showFlash =
    layout === "perform" &&
    results.length > 0 &&
    (phase === "perform" || phase === "feedback");

  let cameraLabel = "Player Ready ✓";
  if (!ready) cameraLabel = "Loading camera…";
  else if (!faceReady) cameraLabel = "Fit your face in the outline";

  return (
    <section className={`screen game game--${layout}`}>
      <h1 className="screen-title">{TITLES[layout]}</h1>

      {cameraError && <p className="game__error">{cameraError}</p>}
      {poseError && <p className="game__error">{poseError}</p>}

      <div className="game__body">
        <div className="game__side">
          {layout === "instructions" && <InstructionsPanel />}
          {layout === "position" && <PositionPanel />}
          {layout === "memorise" && (
            <MemorisePanel sequence={sequence} round={round} />
          )}
          {layout === "perform" && (
            <PerformPanel state={game.state} inFrame={detector.inFrame} />
          )}
        </div>

        {/* The camera stays mounted in this exact spot for the whole game;
            only CSS moves or hides it, so the webcam never restarts. */}
        <div
          className="game__camera-column"
          aria-hidden={layout === "memorise"}
        >
          <div className="panel game__camera-panel">
            {layout === "instructions" && (
              <p className="game__camera-label">{cameraLabel}</p>
            )}
            <div className="game__camera">
              <video ref={videoRef} className="game__video" playsInline muted />
              {/* Skeleton hidden on the instructions screen so the face outline reads clearly. */}
              {layout !== "instructions" && (
                <PoseOverlay
                  videoRef={videoRef}
                  posesRef={posesRef}
                  connections={connections}
                />
              )}
              {layout === "instructions" && <FaceGuide ready={faceReady} />}
              {layout === "position" && (
                <p
                  className={`game__position-status game__position-status--${positionStatus}`}
                  aria-live="polite"
                >
                  {POSITION_MESSAGES[positionStatus]}
                </p>
              )}
              {/* key: a fresh badge for every new result */}
              {showFlash && (
                <ResultFlash
                  key={`${round}-${results.length}`}
                  correct={results.at(-1)}
                />
              )}
            </div>

            {layout === "position" && (
              <div className="game__hold" aria-hidden="true">
                <div
                  className="game__hold-fill"
                  style={{ width: `${holdProgress * 100}%` }}
                />
              </div>
            )}
          </div>

          {layout === "instructions" && (
            <button
              type="button"
              className="button game__start"
              onClick={handleStart}
              disabled={!ready || !faceReady}
              data-sound="pic_confirm" // the "photo taken" sound instead of the usual click
            >
              Start
            </button>
          )}
        </div>
      </div>

      {/* Screen 5: one bar per movement, under the camera and timer */}
      {layout === "perform" && (
        <ResultBars sequence={sequence} results={results} phase={phase} />
      )}
    </section>
  );
}

export default MovementGame;
