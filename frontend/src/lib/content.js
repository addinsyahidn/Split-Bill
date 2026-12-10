// Isi cerita (kontak + templat skenario) dibaca langsung dari src/data/content.json.
// Database hanya dipakai untuk data pemain (plays & feedback), bukan untuk cerita.

import bundled from "../data/content.json";

export async function loadContent() {
  return { contacts: bundled.contacts, templates: bundled.templates, source: "bawaan" };
}
