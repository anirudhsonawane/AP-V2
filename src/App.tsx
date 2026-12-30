import { useState } from "react";

import { Preloader } from "./components/preloader/Preloader";
import { HomeShowcase } from "./components/home/HomeShowcase";

export default function App() {
  const [playKey, setPlayKey] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const handleReplay = () => {
    setRevealed(false);
    setPlayKey((k) => k + 1);
  };

  return (
    <>
      <Preloader
        title="AYUSH"
        subtitle="Pharma & Engineering"
        playKey={playKey}
        onRevealStart={() => setRevealed(true)}
      />

      <HomeShowcase revealed={revealed} onReplayIntro={handleReplay} />
    </>
  );
}
