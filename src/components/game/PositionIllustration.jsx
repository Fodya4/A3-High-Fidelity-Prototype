// A figure with arms spread wide, fully inside a camera frame, standing on an X.
// Shows visitors how far back to stand. Styled in MovementGame.css.
function PositionIllustration() {
  const joints = [
    [58, 74],
    [89, 74],
    [120, 74],
    [151, 74],
    [182, 74],
  ];

  return (
    <svg
      className="position-illustration"
      viewBox="0 0 240 200"
      role="img"
      aria-label="A person standing back from the camera with arms stretched out wide, fully inside the frame"
    >
      {/* The camera frame */}
      <rect
        className="position-illustration__frame"
        x="8"
        y="8"
        width="224"
        height="150"
        rx="14"
      />

      {/* The figure: head, body, outstretched arms, legs */}
      <g className="position-illustration__figure">
        <circle cx="120" cy="46" r="11" />
        <line x1="120" y1="60" x2="120" y2="108" />
        <line x1="58" y1="74" x2="182" y2="74" />
        <line x1="120" y1="108" x2="106" y2="146" />
        <line x1="120" y1="108" x2="134" y2="146" />
      </g>

      {/* Tracking dots along the arms */}
      <g className="position-illustration__joints">
        {joints.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.5" />
        ))}
      </g>

      {/* The X on the floor */}
      <g className="position-illustration__x">
        <line x1="108" y1="170" x2="132" y2="190" />
        <line x1="132" y1="170" x2="108" y2="190" />
      </g>
    </svg>
  );
}

export default PositionIllustration;
