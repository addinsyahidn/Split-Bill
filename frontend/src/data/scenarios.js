// Fungsi pembantu untuk menyusun gelembung chat dari sebuah kejadian.
// Isi cerita (kontak & skenario) ada di database; cadangannya di content.json.

// ===== Aturan pesan =====
//   if: "flag"     -> pesan hanya muncul jika flag ada
//   unless: "flag" -> pesan hanya muncul jika flag TIDAK ada
export function filterMsgs(list, flags) {
  return (list || []).filter(
    (m) => (!m.if || flags[m.if]) && (!m.unless || !flags[m.unless])
  );
}

// ===== Kejadian bertahap =====
// done[idKejadian] = daftar pilihan yang sudah diambil (jalur).
// Sebuah pilihan boleh punya `next` = { messages, choices } (langkah lanjutan).
// Kejadian selesai kalau pilihan terakhir tidak punya `next`.
export function isComplete(scene, done) {
  const path = done[scene.id];
  return Boolean(path && path.length > 0 && !path[path.length - 1].next);
}

// Semua gelembung pesan dari awal kejadian sampai pilihan terakhir pada jalur.
export function buildItems(scene, path, flags) {
  const items = [...filterMsgs(scene.messages, flags)];
  for (const pick of path) {
    items.push({ me: true, text: pick.text });
    items.push(...filterMsgs(pick.after, flags));
    if (pick.next) items.push(...filterMsgs(pick.next.messages, flags));
  }
  return items;
}

// Pilihan yang sedang ditawarkan setelah jalur tertentu.
export function currentChoices(scene, path) {
  if (path.length === 0) return scene.choices;
  const last = path[path.length - 1];
  return last.next ? last.next.choices : [];
}
