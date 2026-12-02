// The soft wave shapes from the Figma backgrounds, drawn behind every screen.
// preserveAspectRatio="none" stretches the drawing to fill any screen size.
function BackgroundWaves() {
  return (
    <svg
      className="background-waves"
      viewBox="0 0 1440 900"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wave-top-right" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5a2be0" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#2a0b8a" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="wave-bottom-left" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5a2be0" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#3a14a6" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* Top right: a wave sweeping down from the top edge to the right edge */}
      <path
        d="M860 0 C 960 70, 1060 130, 1190 150 C 1300 168, 1380 185, 1440 230 L 1440 0 Z"
        fill="url(#wave-top-right)"
      />

      {/* Bottom left: a wave rising from the bottom edge to the left edge */}
      <path
        d="M0 720 C 110 745, 210 780, 290 825 C 350 860, 390 885, 420 900 L 0 900 Z"
        fill="url(#wave-bottom-left)"
      />
    </svg>
  );
}

export default BackgroundWaves;
