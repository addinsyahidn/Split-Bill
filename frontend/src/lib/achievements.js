// Lencana / pencapaian (Achievements) lokal di browser.
const KEY = "splitbill.badges.v1";

export const BADGES = [
  { id: "first_play", icon: "🧾", title: "Struk Pertama", desc: "Selesaikan permainan pertamamu" },
  { id: "perfect_int", icon: "🛡️", title: "Integritas Penuh", desc: "Capai nilai Integritas 100" },
  { id: "perfect_rel", icon: "🤝", title: "Sahabat Sejati", desc: "Capai nilai Relasi 100" },
  { id: "balanced", icon: "⚖️", title: "Seimbang", desc: "Bertahan dengan Integritas & Relasi ≥ 80" },
  { id: "survivor", icon: "💪", title: "Tahan Banting", desc: "Ambil minimal 15 keputusan dalam satu sesi" },
  { id: "clutch", icon: "😅", title: "Selamat Tipis", desc: "Bertahan dengan salah satu nilai ≤ 20" },
  { id: "hard_win", icon: "🔥", title: "Penakluk Sulit", desc: "Bertahan sampai akhir di Mode Sulit" },
  { id: "challenge_win", icon: "⏱️", title: "Tuntas 10 Kasus", desc: "Tuntaskan Mode Tantangan 10 tanpa kalah" },
];

export function getUnlockedBadges() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveUnlocked(ids) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* abaikan */
  }
}

export function clearBadges() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}

// Periksa pencapaian baru dari kondisi permainan. Mengembalikan daftar objek BADGES yang baru terbuka.
export function checkBadges({ integrity, relation, decisions, lost, mode, finished }) {
  const earned = new Set(getUnlockedBadges());
  const newly = [];

  function grant(id) {
    if (!earned.has(id)) {
      earned.add(id);
      const b = BADGES.find((x) => x.id === id);
      if (b) newly.push(b);
    }
  }

  if (integrity >= 100) grant("perfect_int");
  if (relation >= 100) grant("perfect_rel");
  if (decisions >= 15) grant("survivor");

  if (finished) {
    grant("first_play");
    if (!lost) {
      if (integrity >= 80 && relation >= 80) grant("balanced");
      if (integrity <= 20 || relation <= 20) grant("clutch");
      if (mode === "hard") grant("hard_win");
      if (mode === "challenge" && decisions >= 10) grant("challenge_win");
    }
  }

  if (newly.length > 0) saveUnlocked([...earned]);
  return newly;
}
