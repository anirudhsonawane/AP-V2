import { useCallback, useEffect, useRef, useState } from "react";

import { Preloader } from "./components/preloader/Preloader";
import { HomeShowcase } from "./components/home/HomeShowcase";
import { ServicesPage } from "./components/services/ServicesPage";
import { PageTransition } from "./components/transition/PageTransition";

type RouteView = "home" | "services";

function readInitialRoute(): RouteView {
  if (typeof window === "undefined") return "home";
  return window.location.pathname.startsWith("/services")
    ? "services"
    : "home";
}

export default function App() {
  const initialRoute = readInitialRoute();
  const [playKey, setPlayKey] = useState(0);
  // Play the curved Dusk Blue preloader on refresh for both Home and Services
  const [showPreloader, setShowPreloader] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [route, setRoute] = useState<RouteView>(initialRoute);
  const [serviceStartIdx, setServiceStartIdx] = useState(0);

  // Curved wave transition state
  const [txKey, setTxKey] = useState(0);
  const [txLabel, setTxLabel] = useState("SERVICES");
  const pendingRef = useRef<{ route: RouteView; serviceIdx: number } | null>(
    null,
  );

  // Sync browser back/forward buttons
  useEffect(() => {
    const onPop = () => {
      const next = readInitialRoute();
      setRoute(next);
      setShowPreloader(false);
      setRevealed(true);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigateWithWave = useCallback(
    (target: RouteView, serviceIdx = 0) => {
      if (target === route && target === "home") return;
      pendingRef.current = { route: target, serviceIdx };
      setTxLabel(target === "services" ? "SERVICES" : "AYUSH");
      setTxKey((k) => k + 1);
    },
    [route],
  );

  const handleTransitionMidpoint = useCallback(() => {
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;

    setServiceStartIdx(pending.serviceIdx);
    setShowPreloader(false);
    setRoute(pending.route);
    // Wait until the curved wave starts peeling up before firing the landing spin-in
    setRevealed(false);

    const nextPath = pending.route === "services" ? "/services" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
  }, []);

  const handleReplay = () => {
    setShowPreloader(true);
    setRevealed(false);
    setPlayKey((k) => k + 1);
  };

  return (
    <>
      {showPreloader && (
        <Preloader
          title="AYUSH"
          subtitle="Pharma & Engineering"
          playKey={playKey}
          onRevealStart={() => setRevealed(true)}
          onComplete={() => setShowPreloader(false)}
        />
      )}

      {route === "home" ? (
        <HomeShowcase
          revealed={revealed}
          onReplayIntro={handleReplay}
          onOpenServices={(idx = 0) => navigateWithWave("services", idx)}
        />
      ) : (
        <ServicesPage
          initialIndex={serviceStartIdx}
          revealed={revealed}
          onGoHome={() => navigateWithWave("home")}
        />
      )}

      <PageTransition
        triggerKey={txKey}
        label={txLabel}
        onMidpoint={handleTransitionMidpoint}
        onPeelStart={() => setRevealed(true)}
      />
    </>
  );
}
