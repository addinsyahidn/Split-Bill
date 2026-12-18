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

// Jam (menit sejak 00.00) setelah sebuah penanda waktu di chat, mis. "Malamnya" atau "Besok paginya".
// prev  = jam pesan sebelumnya; start = jam awal kejadian (dipakai supaya jamnya sedikit bervariasi
// antar kejadian, tapi tetap sama setiap kali chat yang sama dibuka).
const at = (h, m = 0) => h * 60 + m;
export function markerTime(text, prev, start) {
  const s = (text || "").toLowerCase();
  const v = (n) => ((start % n) + n) % n;
  let t;
  if (/dihapus|tidak dijawab/.test(s)) t = prev + 1; // kejadian di chat, bukan lompatan waktu
  else if (/menit kemudian/.test(s)) t = prev + 5;
  else if (/sejam kemudian/.test(s)) t = prev + 60;
  else if (/jam (\d+) malam/.test(s)) {
    const h = Number(/jam (\d+) malam/.exec(s)[1]);
    t = at(h < 12 ? h + 12 : h);
  } else if (/besok pagi/.test(s)) t = at(7, 30) + v(40); // 07.30-08.09
  else if (/besok sore/.test(s)) t = at(16) + v(60); // 16.00-16.59
  else if (/malam/.test(s)) t = Math.max(prev + 30, at(19, 30) + v(60)); // paling cepat 19.30
  else if (/hari presentasi|hari demo/.test(s)) t = at(8) + v(60); // pagi hari H
  else if (/hari kemudian|minggu kemudian|besoknya/.test(s)) t = at(10) + v(240); // hari lain, 10.00-13.59
  else if (/selesai|setelah/.test(s)) t = prev + 90 + v(30);
  else if (/siap kelas/.test(s)) t = prev + 100 + v(20);
  else t = prev + 60 + v(30); // mis. "Di perpustakaan"
  return Math.min(t, Math.max(prev + 1, at(22, 50)));
}
