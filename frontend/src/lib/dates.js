// Kalender cerita: hari kuliah (Senin-Jumat) mulai Senin, 2 November 2026.
// Hari ke-0 = Senin pertama. Hari ke-(-1) = Jumat sebelumnya (obrolan lama).
const START = new Date(2026, 10, 2);

const fmtLong = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const fmtShort = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

function dateOf(n) {
  const weeks = Math.floor(n / 5);
  const dow = ((n % 5) + 5) % 5;
  const d = new Date(START);
  d.setDate(d.getDate() + weeks * 7 + dow);
  return d;
}

export const dayLong = (n) => fmtLong.format(dateOf(n));
export const dayShort = (n) => fmtShort.format(dateOf(n));

const pad = (n) => String(n).padStart(2, "0");

// menit sejak tengah malam -> "08.15"
export function clock(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}.${pad(m % 60)}`;
}
