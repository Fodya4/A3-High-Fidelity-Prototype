import "./CornerFrame.css";

// Viewfinder-style corner brackets around any content.
// The four corners are decorative, so screen readers skip them (aria-hidden).
function CornerFrame({ children, className = "" }) {
  return (
    <div className={`corner-frame ${className}`}>
      <span
        className="corner-frame__corner corner-frame__corner--tl"
        aria-hidden="true"
      />
      <span
        className="corner-frame__corner corner-frame__corner--tr"
        aria-hidden="true"
      />
      <span
        className="corner-frame__corner corner-frame__corner--bl"
        aria-hidden="true"
      />
      <span
        className="corner-frame__corner corner-frame__corner--br"
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

export default CornerFrame;
