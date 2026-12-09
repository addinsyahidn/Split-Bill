import { isComplete } from "./scenarios";

// Setiap cerita terikat ke satu kontak/grup (field `chat`) dan hanya dipakai sekali per permainan.
// Cerita yang tersisa muncul dalam urutan acak, maksimal satu cerita berjalan per kontak.
//
// Aturan baris pesan di content.json:
//   "teks"        -> pesan dari kontak (chat pribadi)
//   "@Nama teks"  -> pesan dari anggota grup bernama Nama ("@a"/"@b" = anggota acak, untuk data lama)
//   "~teks"       -> penanda waktu di tengah chat, mis. "~Seminggu kemudian"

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

  let tpl = null;
  let contact = null;
  for (const t of shuffle(templates.filter((t) => !used.has(t.key)))) {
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
      at: eventNo % 2 === 0 ? rand(450, 720) : rand(900, 1140), // menit sejak 00.00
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
