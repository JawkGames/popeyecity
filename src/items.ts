const names = [
  "Bat",
  "Pipe",
  "Anchor",
  "Plank",
  "Crowbar",
  "Wrench",
  "Rod",
  "Oar",
  "Chain",
  "Hammer",
  "Broom",
  "Bottle",
  "Lid",
  "Rope",
  "Cutlass",
  "Mallet",
];
export const items = names.map((name, id) => ({
  name,
  art: "w" + id,
  strength: [
    1.4, 1.5, 2.2, 1.3, 1.5, 1.8, 1.18, 1.32, 1.6, 1.75, 1.24, 1.55, 1.25, 1.18,
    1.45, 2.35,
  ][id],
  reach: [
    177, 169, 153, 180, 158, 151, 240, 215, 224, 146, 202, 130, 135, 233, 181,
    166,
  ][id],
  delay: [
    1, 0.98, 1.5, 1.03, 0.93, 1.14, 0.86, 1.1, 1.2, 1.17, 0.9, 0.78, 0.84, 0.8,
    0.81, 1.6,
  ][id],
  uses: [8, 10, 12, 6, 11, 12, 5, 7, 10, 8, 5, 3, 14, 9, 12, 9][id],
}));
