import { isComplete } from "./scenarios";

// Tiap cerita terikat ke satu kontak dan dipakai sekali per permainan, urutannya acak.
// Baris pesan di content.json: "teks" = kontak, "@Nama teks" = anggota grup, "~teks" = penanda waktu.
// Kejadian genap muncul pagi, ganjil sore. Cerita dengan `jam: [dari, sampai]` (menit) diprioritaskan ke slot yang cocok.
const SLOT_PAGI = [450, 720];
const SLOT_SORE = [900, 1140];

// Jenis pilihan pertama: curang (Etika turun), keras (Relasi turun), wise (aman)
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

// Membuat satu kejadian dari cerita yang belum dipakai.
export function makeEvent({ eventNo, busy, contacts, templates, flags, scenes }) {
  const byId = Object.fromEntries(contacts.map((c) => [c.id, c]));
  const used = new Set(scenes.map((s) => s.key || s.title));

  const slot = eventNo % 2 === 0 ? SLOT_PAGI : SLOT_SORE;
  const cocok = (t) => !t.jam || (t.jam[0] <= slot[1] && t.jam[1] >= slot[0]);
  const sisa = shuffle(templates.filter((t) => !used.has(t.key)));
  // Cerita yang jamnya cocok dicoba dulu. Kalau yang hanya cocok di slot ini sudah genting, wajib dipilih.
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
  const a = isGroup ? pick(members) : contact.name;
  const vars = { a };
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

  // Jam muncul: irisan slot dan jendela cerita
  const dari = Math.max(slot[0], tpl.jam ? tpl.jam[0] : slot[0]);
  const sampai = Math.min(slot[1], tpl.jam ? tpl.jam[1] : slot[1]);
  const at = dari <= sampai ? rand(dari, sampai) : rand(slot[0], slot[1]);

  // Penalti naik tiap 4 kejadian (maks +60%)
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

  // Kontak bisa menyinggung sikapmu di cerita lain
  const recall = (tpl.ingat || []).find((r) => flags[r.flag]);

  return {
    key: tpl.key,
    scene: {
      id: 1000 + eventNo,
      key: tpl.key,
      chat: contact.id,
      title: tpl.title,
      day: Math.floor(eventNo / 2),
      at,
      context: tpl.ctx ? fill(tpl.ctx) : "",
      messages: [...(recall ? [recall.text] : []), ...tpl.msgs].map(toMsg),
      choices: shuffle(tpl.choices).map((t) => buildChoice(t, true)),
    },
  };
}

// Pastikan selalu ada `target` kejadian yang menunggu dibalas.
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
