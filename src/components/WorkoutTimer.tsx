import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";

type Props = { startedAt: string; className?: string };

function elapsedSeconds(startedAt: string, now: number) {
  const start = Date.parse(startedAt);
  return Number.isFinite(start) ? Math.max(0, Math.floor((now - start) / 1000)) : 0;
}

function formatElapsed(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

export default function WorkoutTimer({ startedAt, className = "" }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const interval = window.setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [startedAt]);

  const seconds = elapsedSeconds(startedAt, now);
  const label = `Temps écoulé : ${formatElapsed(seconds)}`;

  return <span className={`workout-timer ${className}`.trim()} aria-label={label} title={label}>
    <Clock3 size={15} aria-hidden="true" />
    <span aria-hidden="true">{formatElapsed(seconds)}</span>
  </span>;
}

