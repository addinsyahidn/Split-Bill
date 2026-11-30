import { isComplete } from "./scenarios";

// Gaya bicara tiap peran
const STYLE = { friend: "teman", group: "teman", senior: "formal", dosen: "formal", mama: "mama" };

const NAMES = ["Fajar", "Laras", "Yoga", "Mira", "Kevin", "Putri", "Andi", "Tika", "Rafi", "Salsa"];
const MK = ["Statistik", "PKN", "Kalkulus", "Pemrograman Web", "Akuntansi", "Bahasa Inggris", "Psikologi Sosial", "Manajemen"];
const NOM = ["25 ribu", "50 ribu", "75 ribu", "100 ribu", "150 ribu"];

// Jenis pilihan: dipakai untuk mengingat gaya pemain
//   curang = integritas turun, keras = jujur tapi relasi turun, wise = aman/naik
const kindOf = (integrity, relation) =>
  integrity < 0 ? "curang" : relation < 0 ? "keras" : "wise";

// Sambungan ke pilihan lama (dari kejadian lain).
// flag = "<judul templat>|<jenis>", who = peran kontak yang boleh mengucapkannya
const CALLBACKS = [
  { flag: "Titip Absen|curang", who: "friend", text: "Btw, aku masih inget kamu pernah bantuin titip absen dulu 😄" },
  { flag: "Titip Absen|keras", who: "friend", text: "Dulu kamu ketus banget soal absen, hehe. Tapi aku ngerti kok sekarang" },
  { flag: "Screenshot Chat|curang", who: "friend", text: "Dulu screenshot curhatan itu sempat bikin geger ya. Aku masih ngerasa nggak enak" },
  { flag: "Screenshot Chat|wise", who: "friend", text: "Makasih ya dulu udah ingetin soal screenshot. Aku jadi mikir dua kali sebelum nyebar-nyebar" },
  { flag: "Kuis Online|curang", who: "friend", text: "Inget kuis dulu? Kita sama-sama beruntung ya 😅" },
  { flag: "Kuis Online|wise", who: "friend", text: "Kamu tuh yang paling lurus di antara kita, salut deh" },
  { flag: "Data Praktikum|curang", who: "senior", text: "Saya masih ingat soal data praktikum kamu dulu." },
  { flag: "Data Praktikum|wise", who: "senior", text: "Saya masih menghargai kejujuranmu soal data praktikum dulu." },
  { flag: "Split Bill|wise", who: "group", text: "Sejak kejadian split bill dulu, aku selalu hitung per orang lho, makasih ya 😄" },
  { flag: "Split Bill|curang", who: "group", text: "Eh, soal split bill dulu, kayaknya ada yang bayar lebih deh. Aku baru sadar 🤔" },
  { flag: "Numpang Nama|curang", who: "group", text: "Dulu kita sempat ribut soal nama di tugas kelompok ya. Semoga sekarang lebih adil" },
];

// Tindak lanjut kalau orang yang sama pernah membahas topik lain denganmu
const FOLLOW = {
  teman: {
    wise: ["Eh, soal {t} tadi, makasih ya udah ngertiin 🙏"],
    keras: ["Soal {t} tadi, jujur aku masih agak kesel sih 😒", "Tapi yaudahlah, udah lewat"],
    curang: ["Soal {t} tadi... kayaknya kita agak kebablasan ya 😅", "Aku jadi nggak enak sendiri"],
  },
  formal: {
    wise: ["Soal {t} tadi, terima kasih sudah bersikap jujur."],
    keras: ["Soal {t} tadi, saya harap kamu bisa lebih bijak ke depannya."],
    curang: ["Soal {t} tadi, saya masih memikirkannya. Kita bahas lagi nanti."],
  },
  mama: {
    wise: ["Soal {t} tadi, Mama senang kamu jujur ❤️"],
    keras: ["Soal {t} tadi, Mama agak kepikiran, Nak."],
    curang: ["Soal {t} tadi, Mama masih ragu, Nak 🥹"],
  },
};

const CONNECT = {
  teman: ["Eh, ganti topik ya.", "Btw ada satu hal lagi.", "Oh iya, hampir lupa."],
  formal: ["Satu hal lagi.", "Ada hal lain yang perlu saya sampaikan."],
  mama: ["Oh iya Nak.", "Satu lagi ya Nak."],
};

// Langkah lanjutan umum untuk pilihan curang/keras yang tidak punya langkah khusus.
// Pilihan yang jujur dan peduli ("wise") sengaja tidak punya kelanjutan: percakapan selesai.
const GENERIC = {
  teman: {
    curang: {
      m: ["Eh, kayaknya ada yang mulai curiga soal tadi 😰", "Gimana nih? Kamu maunya gimana?"],
      c: [
        ["Kita ngaku aja, daripada makin runyam", 10, -5, "Mengaku sebelum ketahuan meringankan akibat dan menjaga harga dirimu.", ["Hah... iya sih. Yaudah, kita hadapi bareng"]],
        ["Tutup-tutupi aja, jangan ada yang tahu", -15, 5, "Menutupi kesalahan hanya menunda masalah dan memperbesar taruhannya.", ["Oke, kita pura-pura nggak ada apa-apa 🤫"]],
        ["Salahin {x} aja, dia kan nggak ada di sini", -20, -10, "Melempar kesalahan ke orang yang tidak bisa membela diri adalah ketidakadilan.", ["Hmm... kasihan sih. Tapi yaudah deh 😬"]],
      ],
    },
    keras: {
      m: ["Soal omonganmu tadi... aku masih kepikiran", "Kamu nggak sadar sih tadi agak nyelekit"],
      c: [
        ["Maaf ya, caraku tadi kurang enak. Maksudku baik", 5, 10, "Meminta maaf atas cara bicara tanpa mengubah prinsipmu memperbaiki hubungan.", ["Iya, aku ngerti kok. Makasih ya udah ngomong baik-baik"]],
        ["Aku nggak menyesal, aku cuma jujur", 0, -10, "Jujur tanpa empati sering membuat pesannya tidak diterima.", ["Yaudah, terserah kamu..."]],
        ["Boleh kujelaskan alasanku pelan-pelan?", 10, 5, "Menjelaskan dengan tenang membuka ruang saling memahami.", ["Boleh. Aku dengerin ya"]],
      ],
    },
  },
  formal: {
    curang: {
      m: ["Saya mendapat kabar bahwa ada yang janggal terkait hal tadi.", "Apakah ada yang ingin kamu luruskan sekarang?"],
      c: [
        ["Benar, tadi saya tidak jujur. Mohon maaf", 15, -5, "Mengakui kesalahan sebelum ditanya lebih jauh menunjukkan integritas.", ["Terima kasih sudah mengakui. Kita selesaikan baik-baik."]],
        ["Tidak ada, semuanya sudah benar", -20, -10, "Mempertahankan ketidakjujuran saat diberi kesempatan meluruskan memperburuk keadaan.", ["Baik. Saya akan periksa lebih lanjut."]],
        ["Mungkin ada kesalahpahaman", -10, 0, "Menyebut kesalahpahaman tanpa mengakui bagianmu hanya menunda penyelesaian.", ["Baik, kita lihat nanti."]],
      ],
    },
    keras: {
      m: ["Penyampaianmu tadi cukup tajam. Saya hanya ingin mengingatkan.", "Kritik lebih mudah diterima kalau disampaikan dengan baik."],
      c: [
        ["Terima kasih, akan saya perbaiki", 5, 10, "Menerima masukan dengan rendah hati memperbaiki hubungan.", ["Bagus. Terus belajar ya."]],
        ["Saya hanya menyampaikan fakta", 0, -10, "Fakta yang benar tetap perlu disampaikan dengan cara yang tepat.", ["Baik, tapi tolong dipikirkan."]],
        ["Mohon maaf, akan saya perhatikan lagi", 5, 5, "Meminta maaf atas cara menyampaikan tidak mengurangi kebenaran pesanmu.", ["Terima kasih."]],
      ],
    },
  },
  mama: {
    curang: {
      m: ["Nak, Mama merasa ada yang belum kamu ceritakan.", "Mama nggak marah, Mama cuma mau dengar yang jujur 🥹"],
      c: [
        ["Maaf Ma, tadi aku nggak jujur", 15, 10, "Mengaku pada orang yang menyayangimu meringankan beban dan mempererat hubungan.", ["Makasih ya Nak udah cerita ❤️", "Kita cari jalan keluarnya sama-sama"]],
        ["Nggak ada kok Ma", -15, -5, "Menolak jujur saat diberi kesempatan memperbesar jarak.", ["Yaudah Nak... Mama percaya aja ya 🥹"]],
        ["Nanti aku cerita ya Ma", 0, 5, "Menunda pengakuan masih memberi ruang untuk jujur, selama benar-benar dilakukan.", ["Iya Nak, Mama tunggu ya ❤️"]],
      ],
    },
    keras: {
      m: ["Nak, kok tadi jawabnya ketus ya?", "Mama jadi kepikiran..."],
      c: [
        ["Maaf Ma, aku lagi capek", 5, 10, "Meminta maaf dan menjelaskan keadaanmu membuat orang lain mengerti.", ["Iya Nak, istirahat ya ❤️"]],
        ["Biasa aja Ma", 0, -10, "Menepis kekhawatiran orang yang peduli membuat jarak.", ["Yaudah deh Nak..."]],
        ["Maaf Ma, aku coba lebih sabar", 10, 10, "Mau memperbaiki diri adalah tanda kedewasaan.", ["Anak Mama pintar ❤️"]],
      ],
    },
  },
};


// Langkah ketiga: akibat lanjutan dari pilihan curang/keras di langkah kedua.
const DAMPAK = {
  teman: {
    curang: {
      m: ["Beberapa hari kemudian...", "Ternyata masalah tadi nggak hilang gitu aja, ada yang nanyain lagi 😟", "Aku udah nggak enak tidur. Kamu masih tenang-tenang aja?"],
      c: [
        ["Jujur, aku juga nggak tenang. Yuk selesaikan dengan benar", 15, 5, "Berhenti menutupi dan memperbaiki, walau terlambat, tetap lebih baik daripada terus bersembunyi.", ["Akhirnya... makasih ya udah mau jujur. Aku temenin"]],
        ["Santai aja, lama-lama juga dilupain orang", -15, -5, "Berharap masalah dilupakan membuat kebiasaan menghindar makin kuat.", ["Hmm... kok kamu enteng banget sih"]],
        ["Jangan bawa-bawa aku ya kalau ada yang nanya", -20, -15, "Lepas tangan dari kesalahan bersama merusak kepercayaan teman.", ["Oh gitu. Aku kira kita sepakat dari awal 😔"]],
      ],
    },
    keras: {
      m: ["Beberapa hari kemudian...", "Aku lihat dia jadi jarang ngobrol sama kita. Katanya masih sakit hati soal kemarin", "Menurutmu gimana?"],
      c: [
        ["Aku samperin dia dan minta maaf langsung", 10, 15, "Mendatangi langsung menunjukkan kamu menghargai perasaannya.", ["Bagus. Semoga dia mau ngobrol lagi ya"]],
        ["Biarin aja, dia yang baper", 0, -15, "Menyalahkan perasaan orang lain membuat hubungan makin menjauh.", ["Hmm, kamu nggak mau coba benerin?"]],
        ["Kita kasih waktu dulu, nanti kuajak ngobrol", 5, 5, "Memberi ruang itu wajar, selama kamu benar-benar menindaklanjuti.", ["Oke, tapi jangan kelamaan ya"]],
      ],
    },
  },
  formal: {
    curang: {
      m: ["Beberapa hari kemudian...", "Persoalan kemarin kembali dibahas dan ada pihak yang meminta klarifikasi.", "Ini kesempatan terakhir untuk menjelaskan secara jujur."],
      c: [
        ["Saya akan jelaskan apa adanya dan siap menerima konsekuensinya", 20, -5, "Bertanggung jawab penuh, walau berat, memulihkan kepercayaan dalam jangka panjang.", ["Saya hargai kejujuran Anda. Kita bahas langkah selanjutnya."]],
        ["Saya tetap pada keterangan sebelumnya", -20, -10, "Terus mempertahankan keterangan yang tidak benar memperbesar risiko dan kerugian.", ["Baik. Saya catat keterangan tersebut."]],
        ["Saya mohon kebijaksanaan, ini kali pertama", -5, 5, "Memohon keringanan tanpa mengakui kesalahan secara utuh kurang meyakinkan.", ["Akan kami pertimbangkan."]],
      ],
    },
    keras: {
      m: ["Beberapa hari kemudian...", "Ada masukan bahwa gaya komunikasimu kerap membuat orang enggan bertanya.", "Bagaimana tanggapanmu?"],
      c: [
        ["Terima kasih atas masukannya. Saya akan belajar menyampaikan dengan lebih baik", 10, 10, "Terbuka pada masukan adalah tanda kedewasaan.", ["Bagus, saya yakin kamu bisa."]],
        ["Menurut saya mereka yang terlalu sensitif", 0, -15, "Menolak masukan tanpa refleksi menutup kesempatan berkembang.", ["Baik, tapi mohon dipikirkan kembali."]],
      ],
    },
  },
  mama: {
    curang: {
      m: ["Beberapa hari kemudian...", "Nak, tadi ada telepon dari kampus. Mama jadi kaget...", "Mama nggak mau menduga-duga. Kamu mau jelaskan?"],
      c: [
        ["Maaf Ma, aku salah. Aku ceritakan semuanya", 20, 10, "Jujur penuh kepada keluarga, walau terlambat, meringankan beban.", ["Makasih Nak udah mau terbuka. Mama di sini ❤️"]],
        ["Itu salah paham aja Ma", -15, -10, "Menyebut salah paham untuk menutupi fakta membuat orang tua makin cemas.", ["Yaudah Nak... tapi Mama tetap kepikiran 🥹"]],
      ],
    },
    keras: {
      m: ["Beberapa hari kemudian...", "Nak, tadi kamu ngomong ke adik agak keras ya. Dia sampai nangis...", "Mama cuma mau kamu ingat, orang yang sayang sama kamu juga bisa terluka"],
      c: [
        ["Aku minta maaf ke adik dulu ya Ma", 10, 15, "Memperbaiki hubungan dengan tindakan nyata lebih berarti daripada sekadar kata.", ["Anak Mama baik ❤️ Dia pasti senang"]],
        ["Ya habis dia bandel Ma", 0, -10, "Membenarkan diri tanpa melihat perasaan orang lain membuat masalah berulang.", ["Iya Nak, tapi coba dipikirkan caranya ya"]],
      ],
    },
  },
};

// Lanjutan ringan untuk pilihan yang bijak: percakapan tidak langsung berhenti,
// tapi suasananya lebih hangat. Satu opsi sengaja agak ketus untuk menguji konsistensi.
const WISE = {
  teman: {
    m: ["Makasih ya, jadi lega sih ngobrol sama kamu", "Btw, kamu sendiri lagi sibuk apa akhir-akhir ini?"],
    c: [
      ["Lumayan sibuk, tapi seru. Cerita dong kabarmu", 0, 10, "Bertanya balik menunjukkan kamu peduli, bukan hanya didengarkan.", ["Hehe, panjang ceritanya. Jadi gini..."]],
      ["Biasa aja, tugas numpuk", 0, 0, "Jawaban singkat tidak salah, tapi bisa menutup obrolan hangat.", ["Sama dong. Semangat ya!"]],
      ["Udah ya, aku mau lanjut kerjain tugas", 0, -5, "Menutup obrolan tiba-tiba terasa dingin setelah suasana hangat.", ["Oh... yaudah, semangat ya"]],
    ],
  },
  formal: {
    m: ["Terima kasih atas tanggapanmu.", "Semoga ke depan kita bisa saling terbuka seperti ini."],
    c: [
      ["Terima kasih kembali, saya akan lebih berhati-hati", 5, 5, "Menerima masukan dengan rendah hati memperkuat kepercayaan.", ["Baik, saya percaya kamu bisa."]],
      ["Baik, terima kasih", 0, 0, "Jawaban singkat yang sopan sudah cukup.", ["Sama-sama."]],
    ],
  },
  mama: {
    m: ["Makasih ya Nak, Mama bangga sama kamu ❤️", "Jangan lupa makan dan istirahat ya"],
    c: [
      ["Iya Ma, Mama juga jaga kesehatan ya", 0, 10, "Perhatian balik mempererat hubungan keluarga.", ["Iya Nak, sayang kamu ❤️"]],
      ["Iya Ma", 0, 0, "Jawaban singkat tidak salah, tapi bisa lebih hangat.", ["Yaudah, Mama tidur dulu ya Nak"]],
      ["Ma, nanti aja ya, lagi sibuk", 0, -5, "Menolak ngobrol saat orang tua peduli bisa menimbulkan jarak.", ["Oh iya Nak, maaf ganggu"]],
    ],
  },
};

// Obrolan pembuka ringan sebelum topik utama, supaya percakapan terasa lebih natural.
const LEADIN = {
  teman: [
    ["Halo, lagi apa?", "Baru pulang kelas nih, capek banget 😩"],
    ["Woi, udah makan belum?", "Laper parah, kantin tadi penuh banget"],
    ["Eh, kamu sibuk nggak?", "Aku bosen, nggak ada kerjaan"],
    ["Pagi bro", "Ngantuk banget, semalam begadang ngerjain tugas"],
  ],
  formal: [
    ["Selamat siang.", "Maaf mengganggu waktunya sebentar."],
    ["Halo, apa kabar?", "Semoga kuliah hari ini lancar ya."],
  ],
  mama: [
    ["Nak, udah makan belum?", "Jangan lupa istirahat ya, jangan begadang terus ❤️"],
    ["Halo Nak, gimana kuliahnya hari ini?"],
  ],
};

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
 * Membuat satu kejadian acak.
 * recent : key templat yang baru dipakai (dihindari)
 * busy   : id kontak yang sudah punya kejadian menunggu (dihindari)
 * scenes : kejadian yang sudah dibuat; done : { idKejadian: [pilihan...] }
 */
export function makeEvent({ eventNo, recent, busy, contacts, templates, flags, scenes, done }) {
  const byId = Object.fromEntries(contacts.map((c) => [c.id, c]));

  const fresh = templates.filter((t) => !recent.includes(t.key));
  const pool = shuffle(fresh.length ? fresh : templates);

  let tpl = null;
  let contact = null;
  for (const t of pool) {
    const ids = contacts.filter((c) => c.role === t.who && !busy.includes(c.id)).map((c) => c.id);
    if (ids.length) {
      tpl = t;
      contact = byId[pick(ids)];
      break;
    }
  }
  if (!tpl) return null;

  const isGroup = contact.type === "group";
  const members = (contact.members || []).filter((m) => m !== "Kamu");
  const others = shuffle(NAMES.filter((n) => !members.includes(n) && n !== contact.name));

  const a = isGroup ? pick(members) : contact.name;
  const bPool = members.filter((m) => m !== a);
  const b = isGroup ? pick(bPool.length ? bPool : members) : others[2];
  const vars = { a, b, x: others[0], y: others[1], mk: pick(MK), nom: pick(NOM) };

  const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

  const toMsg = (line) => {
    const m = /^@(a|b)\s+(.*)$/.exec(line);
    const text = fill(m ? m[2] : line);
    return isGroup ? { from: m ? vars[m[1]] : a, text } : { text };
  };

  const roleOfContact = contact.role;
  const style = STYLE[roleOfContact];

  // Makin lama, penalti makin berat (maksimal +60%)
  const k = 1 + Math.min(0.6, Math.floor(eventNo / 4) * 0.1);
  const scale = (n) => (n < 0 ? Math.round(n * k) : n);

  // Membangun pilihan (rekursif untuk langkah lanjutan)
  const buildChoice = (tuple, depth) => {
    const top = depth === 0;
    const [text, integrity, relation, feedback, after, nextDef] = tuple;
    const kind = kindOf(integrity, relation);

    let next = null;
    if (nextDef) {
      next = buildNext(nextDef, depth + 1);
    } else if (top && kind !== "wise" && Math.random() < 0.8) {
      next = buildNext(GENERIC[style][kind], 1);
    } else if (top && kind === "wise" && Math.random() < 0.4) {
      next = buildNext(WISE[style], 1);
    } else if (depth === 1 && kind !== "wise" && Math.random() < 0.7) {
      next = buildNext(DAMPAK[style][kind], 2);
    }

    return {
      text: fill(text),
      integrity: scale(integrity),
      relation: scale(relation),
      feedback: fill(feedback),
      after: after.map(toMsg),
      flag: top ? `${tpl.key}|${kind}` : undefined,
      next,
    };
  };
  const buildNext = (n, depth) => ({
    messages: n.m.map(toMsg),
    choices: shuffle(n.c).map((t) => buildChoice(t, depth)),
  });

  // Pembuka: ingat topik terakhir dengan orang yang sama, atau pilihan lama
  const wrap = (text) => (isGroup ? { from: a, text } : { text });
  const prev = [...scenes].reverse().find((s) => s.chat === contact.id && isComplete(s, done));

  let opener = [];
  if (prev && Math.random() < 0.75) {
    const kind = ((done[prev.id][0] || {}).flag || "").split("|")[1] || "wise";
    const topik = prev.title.toLowerCase();
    opener = [
      ...FOLLOW[style][kind].map((s) => wrap(s.replace("{t}", topik))),
      wrap(pick(CONNECT[style])),
    ];
  } else {
    const hits = CALLBACKS.filter((c) => c.who === roleOfContact && flags[c.flag]);
    const hit = hits.length && Math.random() < 0.6 ? pick(hits) : null;
    if (hit) opener = [wrap(hit.text)];
    else if (Math.random() < 0.7) opener = pick(LEADIN[style]).map(wrap);
  }

  return {
    key: tpl.key,
    scene: {
      id: 1000 + eventNo,
      chat: contact.id,
      title: tpl.title,
      day: Math.floor(eventNo / 2), // 2 kejadian per hari kuliah
      at: eventNo % 2 === 0 ? rand(450, 900) : rand(960, 1320), // menit sejak 00.00
      messages: [...opener, ...tpl.msgs.map(toMsg)],
      choices: shuffle(tpl.choices).map((t) => buildChoice(t, 0)),
    },
  };
}

/** Pastikan selalu ada `target` kejadian yang menunggu dibalas. */
export function fillEvents({ game, done, flags, contacts, templates, target = 3 }) {
  const list = [...game.generated];
  let n = game.eventNo;
  let rec = [...game.recent];
  const pending = () => list.filter((s) => !isComplete(s, done));

  while (pending().length < target) {
    const ev = makeEvent({
      eventNo: n,
      recent: rec,
      busy: pending().map((s) => s.chat),
      contacts,
      templates,
      flags,
      scenes: list,
      done,
    });
    if (!ev) break;
    list.push(ev.scene);
    rec = [...rec, ev.key].slice(-12);
    n += 1;
  }
  return { generated: list, eventNo: n, recent: rec };
}
