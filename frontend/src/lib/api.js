// Klien API ke backend (Express). Nama file dipertahankan agar komponen tidak berubah.
// Jika VITE_API_URL kosong, database dianggap mati dan aplikasi tetap jalan tanpa penyimpanan.
const base = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export const dbEnabled = Boolean(base);

export function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// Semua permintaan punya batas waktu supaya game tidak menggantung jika backend lambat/mati.
async function request(path, options, timeoutMs = 8000) {
  if (!dbEnabled) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(base + path, {
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      ...options,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function savePlay(play) {
  const r = await request("/api/plays", { method: "POST", body: JSON.stringify(play) });
  return Boolean(r && r.ok);
}

export async function saveFeedback(feedback) {
  const r = await request("/api/feedback", { method: "POST", body: JSON.stringify(feedback) });
  return Boolean(r && r.ok);
}

export async function fetchStats() {
  return request("/api/stats");
}

// Cerita: batas 4 detik, lewat dari itu game memakai cerita cadangan.
export async function fetchContent() {
  return request("/api/content", undefined, 4000);
}