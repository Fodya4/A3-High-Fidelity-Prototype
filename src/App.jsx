import { useEffect, useState } from "react";
import BackgroundWaves from "./components/shared/BackgroundWaves";
import StartScreen from "./components/screens/StartScreen";
import TermsOfService from "./components/screens/TermsOfService";
import MovementGame from "./components/screens/MovementGame";
import AnalyzingScreen from "./components/screens/AnalyzingScreen";
import Marketplace from "./components/screens/Marketplace";
import { buildProfile } from "./logic/profile";
import { priceFor } from "./logic/pricing";
import { createAuction } from "./logic/auction";
import { playSound, startBackground } from "./lib/sounds";

const MAX_PARTICIPANTS = 30;

// The visitor journey, in order:
// start → consent → game (instructions + position + play) → analyzing → marketplace → (back to start)
function App() {
  const [stage, setStage] = useState("start");
  const [participant, setParticipant] = useState(null); // the current visitor
  // Every participant this session, newest first. Memory only: a reload clears it.
  const [participants, setParticipants] = useState([]);
  const [subjectCount, setSubjectCount] = useState(0);

  // One listener for every button in the app: play its sound, and start the
  // background music on the first click (browsers block audio until then).
  // A button can choose a different sound with data-sound="…" (e.g. the photo Start button).
  useEffect(() => {
    function handleClick(event) {
      const button = event.target.closest("button");
      if (!button) return;
      startBackground();
      playSound(button.dataset.sound ?? "click");
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  function handleGameComplete({ portrait, snapshots, history }) {
    const number = subjectCount + 1;
    const profile = buildProfile(history);
    const newParticipant = {
      id: crypto.randomUUID(),
      number,
      portrait,
      snapshots,
      profile,
      // Scripted once, played back in the marketplace. Bids start from the itemised price.
      auction: createAuction(priceFor(profile, snapshots)),
    };
    setSubjectCount(number);
    setParticipant(newParticipant);
    if (portrait) {
      setParticipants((previous) =>
        [newParticipant, ...previous].slice(0, MAX_PARTICIPANTS)
      );
    }
    setStage("analyzing");
  }

  function handleRestart() {
    setParticipant(null);
    setStage("start");
  }

  return (
    <main className="app">
      <BackgroundWaves />
      {stage === "start" && <StartScreen onBegin={() => setStage("consent")} />}
      {stage === "consent" && (
        <TermsOfService onAccept={() => setStage("game")} />
      )}
      {stage === "game" && <MovementGame onComplete={handleGameComplete} />}
      {stage === "analyzing" && (
        <AnalyzingScreen onDone={() => setStage("marketplace")} />
      )}
      {stage === "marketplace" && (
        <Marketplace
          participant={participant}
          others={participants.filter((other) => other.id !== participant.id)}
          onFinish={handleRestart}
        />
      )}
    </main>
  );
}

export default App;
