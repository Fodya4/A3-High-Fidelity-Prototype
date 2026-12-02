import "./FaceGuide.css";

// Head-and-shoulders outline drawn over the camera on the instructions screen.
// Dashed while waiting for a face, solid green once the face check passes.
function FaceGuide({ ready }) {
  return (
    <svg
      className={`face-guide ${ready ? "face-guide--ready" : ""}`}
      viewBox="0 0 200 240"
      aria-hidden="true"
    >
      <path
        vectorEffect="non-scaling-stroke"
        d="M100 20 C70 20 52 45 54 80 C55 100 62 118 74 130 L74 150 C74 158 68 162 58 166
           C38 173 22 182 16 200 L14 232 L186 232 L184 200 C178 182 162 173 142 166
           C132 162 126 158 126 150 L126 130 C138 118 145 100 146 80 C148 45 130 20 100 20 Z"
      />
    </svg>
  );
}

export default FaceGuide;
