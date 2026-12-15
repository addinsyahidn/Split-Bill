import { isComplete } from "./scenarios";

// Setiap cerita terikat ke satu kontak/grup (field `chat`) dan hanya dipakai sekali per permainan.
// Cerita yang tersisa muncul dalam urutan acak, maksimal satu cerita berjalan per kontak.
//
// Aturan baris pesan di content.json:
//   "teks"        -> pesan dari kontak (chat pribadi)
//   "@Nama teks"  -> pesan dari anggota grup bernama Nama ("@a"/"@b" = anggota acak, untuk data lama)
//   "~teks"       -> penanda waktu di tengah chat, mis. "~Seminggu kemudian"
//
// Jam muncul pesan: kejadian genap muncul di slot pagi (07.30-12.00), kejadian ganjil di slot sore
// (15.00-19.00). Cerita yang isinya terikat waktu (salam "Selamat pagi", "jam 8 pagi", dst.) boleh
// memberi field `jam: [dari, sampai]` (menit sejak 00.00). Cerita seperti itu diprioritaskan ke slot
// yang jamnya cocok, dan jam munculnya dibatasi ke jendela tersebut.
const SLOT_PAGI = [450, 720];
const SLOT_SORE = [900, 1140];

// Cadangan untuk data lama yang masih memakai placeholder {x}, {mk}, {nom}
const NAMES = ["Ucok", "Rini", "Joel", "Dimas", "Hana", "Gilang"];
const MK = ["Algoritma & Pemrograman", "Struktur Data", "Basis Data", "Jaringan Komputer", "Pemrograman Mobile"];
const NOM = ["25 ribu", "50 ribu", "75 ribu", "100 ribu", "150 ribu"];

// Jenis pilihan pertama, dipakai untuk mengingat sikap pemain di cerita lain
//   curang = etika turun, keras = jujur tapi relasi turun, wise = aman/naik
const kindOf = (integrity, relation) =>
  integrity < 0 ? "curang" : relation < 0 ? "keras" : "wise";

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Membuat satu kejadian dari cerita yang belum dipakai.
 * busy   : id kontak yang sudah punya kejadian menunggu (dihindari)
 * scenes : kejadian yang sudah dibuat
 * flags  : sikap pemain di cerita sebelumnya ("<judul>|<jenis>")
 */
export function makeEvent({ eventNo, busy, contacts, templates, flags, scenes }) {
  const byId = Object.fromEntries(contacts.map((c) => [c.id, c]));
  const used = new Set(scenes.map((s) => s.key || s.title));

  const slot = eventNo % 2 === 0 ? SLOT_PAGI : SLOT_SORE;
  const cocok = (t) => !t.jam || (t.jam[0] <= slot[1] && t.jam[1] >= slot[0]);
  const sisa = shuffle(templates.filter((t) => !used.has(t.key)));
  // Cerita yang jamnya cocok dengan slot dicoba dulu; yang tidak cocok hanya jadi cadangan
  // Kalau cerita yang HANYA cocok di slot ini sudah sebanyak slot yang tersisa, wajib dipilih sekarang
  // (supaya di akhir permainan tidak ada cerita khusus pagi yang terpaksa muncul sore, dan sebaliknya)
  const lain = eventNo % 2 === 0 ? SLOT_SORE : SLOT_PAGI;
  const cocokLain = (t) => !t.jam || (t.jam[0] <= lain[1] && t.jam[1] >= lain[0]);
  const wajib = sisa.filter((t) => cocok(t) && !cocokLain(t));
  const genting = wajib.length >= Math.ceil(sisa.length / 2);
  const kandidat = genting
    ? [...wajib, ...sisa.filter((t) => !wajib.includes(t))]
    : [...sisa.filter(cocok), ...sisa.filter((t) => !cocok(t))];

  let tpl = null;
  let contact = null;
  for (const t of kandidat) {
    const ids = t.chat
      ? byId[t.chat] && !busy.includes(t.chat) ? [t.chat] : []
      : contacts.filter((c) => c.role === t.who && !busy.includes(c.id)).map((c) => c.id);
    if (ids.length) {
      tpl = t;
      contact = byId[pick(ids)];
      break;
    }
  }
  if (!tpl) return null;

  const isGroup = contact.type === "group";
  const members = (contact.members || []).filter((m) => m !== "Kamu");
  const others = shuffle(NAMES.filter((n) => !members.includes(n)));
  const a = isGroup ? pick(members) : contact.name;
  const bPool = members.filter((m) => m !== a);
  const b = isGroup ? pick(bPool.length ? bPool : members) : others[2];
  const vars = { a, b, x: others[0], y: others[1], mk: pick(MK), nom: pick(NOM) };
  const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

  const toMsg = (line) => {
    const time = /^~\s*(.*)$/.exec(line);
    if (time) return { system: true, text: fill(time[1]) };
    const who = /^@(\S+)\s+(.*)$/.exec(line);
    const text = fill(who ? who[2] : line);
    if (!isGroup) return { text };
    const from = !who ? a : who[1] === "a" || who[1] === "b" ? vars[who[1]] : who[1];
    return { from, text };
  };

  // Jam muncul pesan: irisan slot dengan jendela cerita (kalau ada), kalau tidak ada irisan pakai slot
  const dari = Math.max(slot[0], tpl.jam ? tpl.jam[0] : slot[0]);
  const sampai = Math.min(slot[1], tpl.jam ? tpl.jam[1] : slot[1]);
  const at = dari <= sampai ? rand(dari, sampai) : rand(slot[0], slot[1]);

  // Makin lama, penalti makin berat (maksimal +60%)
  const k = 1 + Math.min(0.6, Math.floor(eventNo / 4) * 0.1);
  const scale = (n) => (n < 0 ? Math.round(n * k) : n);

  const buildChoice = (tuple, top) => {
    const [text, integrity, relation, feedback, after, nextDef] = tuple;
    return {
      text: fill(text),
      integrity: scale(integrity),
      relation: scale(relation),
      feedback: fill(feedback),
      after: after.map(toMsg),
      flag: top ? `${tpl.key}|${kindOf(integrity, relation)}` : undefined,
      next: nextDef
        ? { messages: nextDef.m.map(toMsg), choices: shuffle(nextDef.c).map((t) => buildChoice(t, false)) }
        : null,
    };
  };

  // Kontak bisa menyinggung sikapmu di cerita lain (kalimatnya khusus untuk kontak ini)
  const recall = (tpl.ingat || []).find((r) => flags[r.flag]);

  return {
    key: tpl.key,
    scene: {
      id: 1000 + eventNo,
      key: tpl.key,
      chat: contact.id,
      title: tpl.title,
      day: Math.floor(eventNo / 2), // 2 kejadian per hari kuliah
      at, // menit sejak 00.00
      // Penjelas kondisi pemain, ditampilkan sebagai catatan di awal kejadian
      context: tpl.ctx ? fill(tpl.ctx) : "",
      messages: [...(recall ? [recall.text] : []), ...tpl.msgs].map(toMsg),
      choices: shuffle(tpl.choices).map((t) => buildChoice(t, true)),
    },
  };
}

/** Pastikan selalu ada `target` kejadian yang menunggu dibalas (selama cerita masih ada). */
export function fillEvents({ game, done, flags, contacts, templates, target = 3 }) {
  const list = [...game.generated];
  let n = game.eventNo;
  let rec = [...game.recent];
  const pending = () => list.filter((s) => !isComplete(s, done));

  while (pending().length < target) {
    const ev = makeEvent({
      eventNo: n,
      busy: pending().map((s) => s.chat),
      contacts,
      templates,
      flags,
      scenes: list,
    });
    if (!ev) break;
    list.push(ev.scene);
    rec = [...rec, ev.key].slice(-12);
    n += 1;
  }
  return { generated: list, eventNo: n, recent: rec };
}
