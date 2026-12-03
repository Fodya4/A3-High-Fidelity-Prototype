import { getMainPose } from "./poseUtils";

// Stricter than the movement threshold: the photo needs a clearly visible face.
export const FACE_CONFIDENCE = 0.5;
const FACE_POINTS = ["nose", "left_eye", "right_eye"];

// Where the nose must be, as fractions of the camera frame (0 = left/top, 1 = right/bottom).
// Matches the area covered by the face outline drawn over the camera (widened with the bigger outline).
export const FACE_ZONE = { left: 0.25, right: 0.75, top: 0.08, bottom: 0.6 };

// True when the main person's nose and both eyes are confidently detected
// AND their face is inside the outline area.
// frame is { width, height } of the camera in pixels.
export function isFaceVisible(poses, frame) {
  const pose = getMainPose(poses);
  if (!pose) return false;

  const points = FACE_POINTS.map((name) =>
    pose.keypoints.find((keypoint) => keypoint.name === name)
  );
  if (!points.every((point) => point && point.confidence >= FACE_CONFIDENCE))
    return false;

  if (!frame?.width) return true; // no frame size yet: skip the position check

  const [nose] = points;
  const x = nose.x / frame.width;
  const y = nose.y / frame.height;
  return (
    x >= FACE_ZONE.left &&
    x <= FACE_ZONE.right &&
    y >= FACE_ZONE.top &&
    y <= FACE_ZONE.bottom
  );
}
