import { useEffect, useState } from "react";
import { isFaceVisible } from "../logic/faceCheck";

export const FACE_STABLE_MS = 800; // face must stay visible this long before counting
const TICK_MS = 100;

// Returns true once a face has been continuously inside the outline for FACE_STABLE_MS.
// Drops back to false the moment it leaves.
export function useFaceInFrame(posesRef, videoRef, { enabled = true } = {}) {
  const [faceReady, setFaceReady] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const video = videoRef.current;
    let visibleSince = null;

    const intervalId = setInterval(() => {
      const now = performance.now();
      const frame = { width: video.videoWidth, height: video.videoHeight };
      if (isFaceVisible(posesRef.current, frame)) {
        if (visibleSince === null) visibleSince = now;
        setFaceReady(now - visibleSince >= FACE_STABLE_MS);
      } else {
        visibleSince = null;
        setFaceReady(false);
      }
    }, TICK_MS);

    return () => clearInterval(intervalId);
  }, [posesRef, videoRef, enabled]);

  return enabled && faceReady;
}
