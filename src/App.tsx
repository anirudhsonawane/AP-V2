import { useState } from "react";

import { Preloader } from "./components/preloader/Preloader";
import "./App.css";

export default function App() {
  const [playKey, setPlayKey] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const handleReplay = () => {
    setLoaded(false);
    setPlayKey((k) => k + 1);
  };

  return (
    <>
      <Preloader
        title="AYUSH"
        subtitle="Pharma & Engineering"
        playKey={playKey}
        onComplete={() => setLoaded(true)}
      />

      <main className="ap-shell" aria-hidden={!loaded}>
        <h1 className="ap-shell-wordmark">AYUSH</h1>
        <p className="ap-shell-note">
          Preloader complete — ready for homepage sections.
        </p>
        <button
          type="button"
          className="ap-shell-replay"
          onClick={handleReplay}
        >
          ↻ Replay Intro
        </button>
      </main>
    </>
  );
}
