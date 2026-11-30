// Memuat isi cerita (kontak + templat skenario).
// Sumber utama: database lewat backend (GET /api/content).
// Cadangan: salinan bawaan src/data/content.json (dipakai jika API mati / belum diatur / datanya kosong).
import bundled from "../data/content.json";
import { fetchContent } from "./api";

const ROLES = ["friend", "group", "mama", "dosen", "senior"];

const okContact = (c) =>
  c && typeof c.id === "string" && typeof c.name === "string" &&
  ["private", "group"].includes(c.type) && ROLES.includes(c.role) && Array.isArray(c.before);

const okChoice = (ch) =>
  Array.isArray(ch) && typeof ch[0] === "string" && Number.isFinite(ch[1]) &&
  Number.isFinite(ch[2]) && typeof ch[3] === "string" && Array.isArray(ch[4]);

const okTemplate = (t) =>
  t && typeof t.key === "string" && typeof t.title === "string" && ROLES.includes(t.who) &&
  Array.isArray(t.msgs) && t.msgs.length > 0 &&
  Array.isArray(t.choices) && t.choices.length > 0 && t.choices.every(okChoice);

export async function loadContent() {
  const fallback = { contacts: bundled.contacts, templates: bundled.templates, source: "bawaan" };

  const remote = await fetchContent();
  if (!remote || !Array.isArray(remote.contacts) || !Array.isArray(remote.templates)) return fallback;

  const contacts = remote.contacts.filter(okContact);
  const templates = remote.templates.filter(okTemplate);

  // harus ada kontak dan templat yang saling cocok
  const usable = templates.filter((t) => contacts.some((c) => c.role === t.who));
  if (contacts.length === 0 || usable.length === 0) return fallback;

  return { contacts, templates: usable, source: "database" };
}
