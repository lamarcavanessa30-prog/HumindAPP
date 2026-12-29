import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, MoonStar, ChartNoAxesCombined } from "lucide-react";
import { documentOpening, prompts } from "@/domain/reflectionPrompts";
export const Route = createFileRoute("/_app/")({
  component: HomePage,
  head: () => ({ meta: [{ title: "Oggi — HuMind" }] }),
});
function HomePage() {
  const [index, setIndex] = useState<number | null>(null);
  useEffect(() => {
    setIndex(documentOpening());
  }, []);
  const i = index ?? 0;
  const split = i === 0 ? 8 : 10;
  return (
    <div className="silk-home">
      <div className="silk-hero">
        <div aria-hidden className="silk-art" />
        <div className="silk-copy">
          <h1 style={{ visibility: index === null ? "hidden" : "visible" }}>
            {prompts[i].slice(0, split)}
            <br />
            <em>{prompts[i].slice(split).trim()}</em>
          </h1>
          <Link className="silk-write" to="/chat" hash={"spunto-" + i}>
            Scrivi <ArrowRight />
          </Link>
          <Link className="silk-secret" to="/chat" hash="segreta">
            <LockKeyhole size={18} />
            Chat segreta
          </Link>
        </div>
      </div>
      <nav className="silk-more" aria-label="Esplora">
        <Link to="/dream-lab">
          <MoonStar size={18} />
          Dream Lab
        </Link>
        <Link to="/insight">
          <ChartNoAxesCombined size={18} />
          Insight e report
        </Link>
      </nav>
    </div>
  );
}
