// Pengaturan lokal (suara notifikasi & Dark Mode) + efek suara Web Audio API.
const KEY = "splitbill.prefs.v1";
const DEFAULT_PREFS = { sound: true, dark: false };

export function getPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { ...DEFAULT_PREFS, ...raw };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* abaikan */
  }
}

let audioCtx = null;
function getCtx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function tone(ctx, freq, startOffset, duration, vol = 0.08, type = "sine") {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// Efek suara ringan tanpa file audio eksternal.
export function playSound(kind, enabled = true) {
  if (!enabled) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (kind === "incoming") {
      tone(ctx, 880, 0, 0.09, 0.06);
      tone(ctx, 1175, 0.06, 0.12, 0.06);
    } else if (kind === "send") {
      tone(ctx, 520, 0, 0.07, 0.05);
    } else if (kind === "win") {
      tone(ctx, 523, 0, 0.12, 0.07);
      tone(ctx, 659, 0.1, 0.12, 0.07);
      tone(ctx, 784, 0.2, 0.22, 0.08);
    } else if (kind === "lose") {
      tone(ctx, 330, 0, 0.16, 0.07, "triangle");
      tone(ctx, 247, 0.15, 0.26, 0.07, "triangle");
    }
  } catch {
    /* abaikan jika browser memblokir audio */
  }
}
