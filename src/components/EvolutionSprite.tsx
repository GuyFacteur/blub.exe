import { getBlubEvolution } from "../data/evolutions";

type Props = {
  level: number;
  className?: string;
  loading?: "eager" | "lazy";
  decorative?: boolean;
};

export default function EvolutionSprite({ level, className = "", loading = "eager", decorative = false }: Props) {
  const evolution = getBlubEvolution(level);
  return (
    <img
      key={evolution.level}
      className={`evolution-sprite ${className}`}
      src={evolution.sprite}
      alt={decorative ? "" : `Blub, ${evolution.name}, niveau ${evolution.level}`}
      loading={loading}
      decoding="async"
    />
  );
}
