import { getMainPose, getKeypoint, distance } from "./poseUtils";
import { evaluateMovements } from "./movements";

// Tuning numbers for the "Get Into Position" check.
// Shoulder width is measured as a fraction of the camera frame's width.
export const POSITION = {
  tooCloseShoulderRatio: 0.22, // above this, the full wingspan won't fit on screen
  tooFarShoulderRatio: 0.08, // below this, the body is too small to track reliably
  edgeMargin: 0.04, // wrists closer than 4% to the frame edge count as "cut off"
};

// Returns one of:
//   'not-visible' — no person, or shoulders not detected
//   'too-close'   — too big in frame, or a hand at the edge
//   'too-far'     — too small in frame
//   'stretch'     — distance is fine, but not doing the arms-out pose yet
//   'in-pose'     — arms out, fully inside the frame
// frame is { width, height } of the camera in pixels.
export function checkPosition(poses, frame) {
  const pose = getMainPose(poses);
  if (!pose || !frame?.width) return "not-visible";

  const leftShoulder = getKeypoint(pose, "left_shoulder");
  const rightShoulder = getKeypoint(pose, "right_shoulder");
  if (!leftShoulder || !rightShoulder) return "not-visible";

  const shoulderRatio = distance(leftShoulder, rightShoulder) / frame.width;
  if (shoulderRatio > POSITION.tooCloseShoulderRatio) return "too-close";
  if (shoulderRatio < POSITION.tooFarShoulderRatio) return "too-far";

  // A detected wrist hugging the edge means their arms are being cut off.
  const margin = POSITION.edgeMargin * frame.width;
  const atEdge = (wrist) =>
    wrist && (wrist.x < margin || wrist.x > frame.width - margin);
  const leftWrist = getKeypoint(pose, "left_wrist");
  const rightWrist = getKeypoint(pose, "right_wrist");
  if (atEdge(leftWrist) || atEdge(rightWrist)) return "too-close";

  if (!evaluateMovements(pose).tPose) return "stretch";
  return "in-pose";
}
