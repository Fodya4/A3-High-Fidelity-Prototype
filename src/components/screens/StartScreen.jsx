import CornerFrame from "../shared/CornerFrame";
import "./StartScreen.css";

// Screen 1: the landing screen.
function StartScreen({ onBegin }) {
  return (
    <section className="screen start-screen">
      <div className="panel start-screen__card">
        <CornerFrame className="start-screen__frame">
          <h1 className="start-screen__title">Complete the Sequence</h1>
        </CornerFrame>
      </div>

      <p className="start-screen__tagline">
        Generate your personalized artwork with a memory-based movement game
      </p>

      <button
        type="button"
        className="button start-screen__button"
        onClick={onBegin}
      >
        Start Game
      </button>
    </section>
  );
}

export default StartScreen;
