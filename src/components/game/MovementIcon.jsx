import { MOVEMENT_VISUALS } from "./movementVisuals";

// The figure is drawn on a 120×120 grid. Arm positions are defined for the
// LEFT side of the screen; the right side is the same, mirrored across the middle (x = 120 - x).
const SHOULDER = [47, 38];
const ARM_POSES = {
  down: { elbow: [41, 55], wrist: [38, 72] },
  up: { elbow: [40, 21], wrist: [36, 5] },
  out: { elbow: [30, 38], wrist: [12, 38] },
  head: { elbow: [32, 24], wrist: [50, 12] },
};
const HIPS = [
  [52, 74],
  [68, 74],
];

function armPoints(pose, side) {
  const mirror = ([x, y]) => (side === "right" ? [120 - x, y] : [x, y]);
  const { elbow, wrist } = ARM_POSES[pose];
  return [mirror(SHOULDER), mirror(elbow), mirror(wrist)];
}

// A glowing neon tile with a stick figure doing the movement.
function MovementIcon({ id }) {
  const visual = MOVEMENT_VISUALS[id];
  const leftArm = armPoints(visual.arms[0], "left");
  const rightArm = armPoints(visual.arms[1], "right");
  const joints = [...leftArm, ...rightArm, ...HIPS];

  return (
    <div className="move-tile" style={{ "--icon-color": visual.color }}>
      <svg
        className="move-tile__figure"
        viewBox="0 0 120 120"
        aria-hidden="true"
      >
        {/* Torso, legs and arms */}
        <path className="move-tile__body" d="M47 38 L73 38 L68 74 L52 74 Z" />
        <line
          className="move-tile__limb move-tile__leg"
          x1="54"
          y1="74"
          x2="51"
          y2="108"
        />
        <line
          className="move-tile__limb move-tile__leg"
          x1="66"
          y1="74"
          x2="69"
          y2="108"
        />
        <polyline className="move-tile__limb" points={leftArm.join(" ")} />
        <polyline className="move-tile__limb" points={rightArm.join(" ")} />
        <circle className="move-tile__head" cx="60" cy="22" r="10" />

        {/* White tracking dots on the joints, like the camera skeleton */}
        <g className="move-tile__joints">
          {joints.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3" />
          ))}
        </g>
      </svg>
    </div>
  );
}

export default MovementIcon;
