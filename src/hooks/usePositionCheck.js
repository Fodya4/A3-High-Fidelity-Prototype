import { useEffect, useState } from "react";
import { checkPosition } from "../logic/positioning";

export const POSITION_HOLD_MS = 1200; // hold the arms-out pose this long to pass
const TICK_MS = 100;

// Watches the visitor while they get into position.
// Returns:
//   status:       a checkPosition result, or 'passed' once they've held the pose long enough
//   holdProgress: 0 to 1, how far through the hold they are (for the progress bar)
export function usePositionCheck(posesRef, videoRef, { enabled }) {
  const [status, setStatus] = useState("not-visible");
  const [holdProgress, setHoldProgress] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const video = videoRef.current;
    let inPoseSince = null;

    const intervalId = setInterval(() => {
      const now = performance.now();
      const frame = { width: video.videoWidth, height: video.videoHeight };
      const result = checkPosition(posesRef.current, frame);

      if (result !== "in-pose") {
        inPoseSince = null;
        setHoldProgress(0);
        setStatus(result);
        return;
      }

      if (inPoseSince === null) inPoseSince = now;
      const progress = Math.min(1, (now - inPoseSince) / POSITION_HOLD_MS);
      setHoldProgress(progress);

      if (progress >= 1) {
        setStatus("passed");
        clearInterval(intervalId); // done: stop checking
      } else {
        setStatus("in-pose");
      }
    }, TICK_MS);

    return () => clearInterval(intervalId);
  }, [posesRef, videoRef, enabled]);

  return { status, holdProgress };
}
