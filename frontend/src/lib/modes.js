// Pilihan mode / tingkat kesulitan permainan.
export const MODES = [
  {
    id: "normal",
    label: "Normal",
    icon: "🙂",
    start: 70,
    minEnd: 6,
    maxDecisions: null,
    mult: 1,
    desc: "Mulai 70/70 · Bebas akhiri setelah 6 keputusan",
  },
  {
    id: "hard",
    label: "Sulit",
    icon: "🔥",
    start: 50,
    minEnd: 6,
    maxDecisions: null,
    mult: 1.25,
    desc: "Mulai 50/50 · Rawan kalah · Bonus skor 1.25×",
  },
  {
    id: "challenge",
    label: "Tantangan 10",
    icon: "⏱️",
    start: 70,
    minEnd: 10,
    maxDecisions: 10,
    mult: 1,
    desc: "Selesai otomatis di 10 keputusan · Adil untuk adu skor",
  },
];

export function getMode(id) {
  return MODES.find((m) => m.id === id) || MODES[0];
}
