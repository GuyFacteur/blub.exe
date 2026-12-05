export type BlubEvolution = {
  readonly level: number;
  readonly name: string;
  readonly sprite: string;
};

export const BLUB_EVOLUTIONS = [
  { level: 1, name: "Œuf de Blub", sprite: "./assets/blub/evolutions/blub-level-01.png" },
  { level: 2, name: "Éclosion", sprite: "./assets/blub/evolutions/blub-level-02.png" },
  { level: 3, name: "Mini Blub", sprite: "./assets/blub/evolutions/blub-level-03.png" },
  { level: 4, name: "Blub Bébé", sprite: "./assets/blub/evolutions/blub-level-04.png" },
  { level: 5, name: "Blub Juvénile", sprite: "./assets/blub/evolutions/blub-level-05.png" },
  { level: 6, name: "Blub Actif", sprite: "./assets/blub/evolutions/blub-level-06.png" },
  { level: 7, name: "Blub Alerte", sprite: "./assets/blub/evolutions/blub-level-07.png" },
  { level: 8, name: "Blub Évolué", sprite: "./assets/blub/evolutions/blub-level-08.png" },
  { level: 9, name: "Blub Éclatant", sprite: "./assets/blub/evolutions/blub-level-09.png" },
  { level: 10, name: "Blub classique", sprite: "./assets/blub/evolutions/blub-level-10.png" },
  { level: 11, name: "Blub Sportif", sprite: "./assets/blub/evolutions/blub-level-11.png" },
  { level: 12, name: "Blub Plombier", sprite: "./assets/blub/evolutions/blub-level-12.png" },
  { level: 13, name: "Blub Hylien", sprite: "./assets/blub/evolutions/blub-level-13.png" },
  { level: 14, name: "Blub Électrik", sprite: "./assets/blub/evolutions/blub-level-14.png" },
  { level: 15, name: "Blub Kirby", sprite: "./assets/blub/evolutions/blub-level-15.png" },
  { level: 16, name: "Blub Dresseur", sprite: "./assets/blub/evolutions/blub-level-16.png" },
  { level: 17, name: "Blub Saiyan", sprite: "./assets/blub/evolutions/blub-level-17.png" },
  { level: 18, name: "Blub Ninja", sprite: "./assets/blub/evolutions/blub-level-18.png" },
  { level: 19, name: "Blub Pirate", sprite: "./assets/blub/evolutions/blub-level-19.png" },
  { level: 20, name: "Blub Héroïque", sprite: "./assets/blub/evolutions/blub-level-20.png" },
  { level: 21, name: "Blub Mecha", sprite: "./assets/blub/evolutions/blub-level-21.png" },
  { level: 22, name: "Blub Astronaute", sprite: "./assets/blub/evolutions/blub-level-22.png" },
  { level: 23, name: "Blub Fantôme", sprite: "./assets/blub/evolutions/blub-level-23.png" },
  { level: 24, name: "Blub Sorcier", sprite: "./assets/blub/evolutions/blub-level-24.png" },
  { level: 25, name: "Blub Draconique", sprite: "./assets/blub/evolutions/blub-level-25.png" },
  { level: 26, name: "Blub DJ", sprite: "./assets/blub/evolutions/blub-level-26.png" },
  { level: 27, name: "Blub Monarque", sprite: "./assets/blub/evolutions/blub-level-27.png" },
  { level: 28, name: "Blub Cyber", sprite: "./assets/blub/evolutions/blub-level-28.png" },
  { level: 29, name: "Blub Céleste", sprite: "./assets/blub/evolutions/blub-level-29.png" },
  { level: 30, name: "Blub Galactique", sprite: "./assets/blub/evolutions/blub-level-30.png" },
] as const satisfies readonly BlubEvolution[];

export function getBlubEvolution(level: number) {
  const safeLevel = Number.isFinite(level) ? Math.min(30, Math.max(1, Math.floor(level))) : 1;
  return BLUB_EVOLUTIONS[safeLevel - 1] ?? BLUB_EVOLUTIONS[0];
}
