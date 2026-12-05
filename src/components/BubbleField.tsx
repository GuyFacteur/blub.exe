import { useEffect, useRef, useState, type CSSProperties } from "react";

type Bubble = {
  id: number;
  x: number;
  size: number;
  duration: number;
  drift: number;
  opacity: number;
  depth: number;
  backgroundSize: string;
  backgroundPosition: string;
};

// Crops are centered on individual bubbles in the supplied transparent PNG atlas.
const sprites = [
  { x: 210, y: 205, diameter: 310 },
  { x: 884, y: 170, diameter: 214 },
  { x: 1133, y: 121, diameter: 172 },
  { x: 1315, y: 130, diameter: 96 },
  { x: 1466, y: 72, diameter: 78 },
  { x: 1645, y: 261, diameter: 120 },
  { x: 115, y: 472, diameter: 86 },
  { x: 201, y: 712, diameter: 184 },
  { x: 490, y: 706, diameter: 110 },
  { x: 707, y: 413, diameter: 94 },
  { x: 1357, y: 418, diameter: 106 },
];

const ATLAS_WIDTH = 1774;
const ATLAS_HEIGHT = 887;
const MAX_BUBBLES = 11;

function makeBubble(id: number): Bubble {
  const depth = Math.floor(Math.random() * 3);
  const sprite = sprites[Math.floor(Math.random() * sprites.length)];
  const size = (14 + Math.random() * 31) * (depth === 0 ? 0.72 : depth === 2 ? 1.16 : 1);
  const scale = size / sprite.diameter;
  const offsetX = -(sprite.x - sprite.diameter / 2) * scale;
  const offsetY = -(sprite.y - sprite.diameter / 2) * scale;

  return {
    id,
    x: 3 + Math.random() * 94,
    size,
    duration: 18 + Math.random() * 15 + depth * 2,
    drift: (Math.random() - 0.5) * (depth === 0 ? 26 : 48),
    opacity: [0.13, 0.2, 0.27][depth],
    depth,
    backgroundSize: `${ATLAS_WIDTH * scale}px ${ATLAS_HEIGHT * scale}px`,
    backgroundPosition: `${offsetX}px ${offsetY}px`,
  };
}

type BubbleStyle = CSSProperties & {
  "--bubble-drift": string;
  "--bubble-opacity": number;
};

export default function BubbleField() {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let active = true;
    let spawnTimer = 0;
    const cleanupTimers = new Set<number>();

    const spawn = () => {
      if (!active) return;
      const bubble = makeBubble(nextId.current++);
      setBubbles((current) => [...current.slice(-(MAX_BUBBLES - 1)), bubble]);

      const cleanupTimer = window.setTimeout(() => {
        cleanupTimers.delete(cleanupTimer);
        setBubbles((current) => current.filter((item) => item.id !== bubble.id));
      }, bubble.duration * 1000);
      cleanupTimers.add(cleanupTimer);

      spawnTimer = window.setTimeout(spawn, 1150 + Math.random() * 1950);
    };

    spawnTimer = window.setTimeout(spawn, 300 + Math.random() * 900);
    return () => {
      active = false;
      window.clearTimeout(spawnTimer);
      cleanupTimers.forEach((timer) => window.clearTimeout(timer));
      cleanupTimers.clear();
    };
  }, []);

  return (
    <div className="aquarium-bubbles" aria-hidden="true">
      {bubbles.map((bubble) => {
        const style: BubbleStyle = {
          left: `${bubble.x}vw`,
          width: bubble.size,
          height: bubble.size,
          zIndex: bubble.depth,
          animationDuration: `${bubble.duration}s`,
          backgroundImage: "url('./images/aquarium-bubble-sprites.png')",
          backgroundSize: bubble.backgroundSize,
          backgroundPosition: bubble.backgroundPosition,
          "--bubble-drift": `${bubble.drift}px`,
          "--bubble-opacity": bubble.opacity,
        };
        return <span className="aquarium-bubble-sprite" key={bubble.id} style={style} />;
      })}
    </div>
  );
}
