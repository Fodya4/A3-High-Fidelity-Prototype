// How each movement looks on screen: neon colour, short label, and the icon's arm positions.
// arms: [arm on the LEFT of the screen, arm on the RIGHT of the screen].
// Icons are drawn mirrored, like the camera feed, so "Right Arm Up" raises the
// arm on the right side of the screen, exactly where the visitor sees their own arm.
export const MOVEMENT_VISUALS = {
  raiseRightHand: {
    color: "var(--neon-purple)",
    short: "Right Arm Up!",
    arms: ["down", "up"],
  },
  raiseLeftHand: {
    color: "var(--neon-cyan)",
    short: "Left Arm Up!",
    arms: ["up", "down"],
  },
  bothHandsUp: {
    color: "var(--neon-yellow)",
    short: "Both Arms Up!",
    arms: ["up", "up"],
  },
  tPose: {
    color: "var(--neon-magenta)",
    short: "Arms to the Side!",
    arms: ["out", "out"],
  },
  handsOnHead: {
    color: "var(--neon-green)",
    short: "Hands on Head!",
    arms: ["head", "head"],
  },
};
