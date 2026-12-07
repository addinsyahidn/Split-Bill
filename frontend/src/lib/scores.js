import { getMode } from "./modes";

// Top Score & Riwayat Struk lokal: disimpan di localStorage browser (tidak butuh backend).
const KEY = "splitbill.scores.v1";
const RECEIPT_KEY = "splitbill.receipts.v1";
const NAME_KEY = "splitbill.name";
export const MAX_SCORES = 10;
export const MAX_RECEIPTS = 15;
export const DEFAULT_NAME = "Pemain";

// Skor = (Integritas + Relasi + 5 x keputusan) x bonus mode. Jika kalah, skor dibagi dua.
export function calcScore({ integrity, relation, decisions, lost, mode = "normal" }) {
  const { mult } = getMode(mode);
  const base = Math.round((integrity + relation + decisions * 5) * mult);
  return lost ? Math.round(base / 2) : base;
}

export function getScores() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// Simpan / perbarui skor satu permainan (berdasarkan id). Mengembalikan peringkat (1..10), 0 jika tidak masuk.
export function recordScore(entry) {
  const list = getScores().filter((e) => e.id !== entry.id);
  list.push(entry);
  list.sort((a, b) => b.score - a.score || a.date - b.date);
  const top = list.slice(0, MAX_SCORES);
  try {
    localStorage.setItem(KEY, JSON.stringify(top));
  } catch {
    /* penyimpanan penuh / diblokir: abaikan */
  }
  return top.findIndex((e) => e.id === entry.id) + 1;
}

export function clearScores() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}

// ===== Riwayat Struk =====
export function getReceipts() {
  try {
    const list = JSON.parse(localStorage.getItem(RECEIPT_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveReceipt(entry) {
  const list = getReceipts().filter((e) => e.id !== entry.id);
  list.unshift(entry);
  const trimmed = list.slice(0, MAX_RECEIPTS);
  try {
    localStorage.setItem(RECEIPT_KEY, JSON.stringify(trimmed));
  } catch {
    /* abaikan */
  }
  return trimmed;
}

export function clearReceipts() {
  try {
    localStorage.removeItem(RECEIPT_KEY);
  } catch {
    /* abaikan */
  }
}

export function getName() {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
}

export function saveName(name) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* abaikan */
  }
}
