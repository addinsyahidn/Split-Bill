import "dotenv/config";
import express from "express";
import cors from "cors";
import pg from "pg";

const { DATABASE_URL, CORS_ORIGIN, PORT = 3000 } = process.env;

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // Supabase
  max: 3,
});

const app = express();
app.use(
  cors({
    origin: CORS_ORIGIN ? CORS_ORIGIN.split(",").map((s) => s.trim()) : true,
  })
);
app.use(express.json({ limit: "100kb" }));

const OUTCOMES = ["selesai", "kalah_integritas", "kalah_relasi", "kalah_keduanya"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

app.get("/", (_req, res) => res.json({ ok: true, service: "split-bill-backend" }));

// Isi cerita: kontak + templat skenario (dari tabel contacts & templates)
app.get("/api/content", async (_req, res) => {
  try {
    const [c, t] = await Promise.all([
      pool.query("select data from contacts order by position"),
      pool.query("select data from templates where active order by position"),
    ]);
    res.set("Cache-Control", "public, max-age=60");
    res.json({ contacts: c.rows.map((r) => r.data), templates: t.rows.map((r) => r.data) });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ ok: false, error: "Gagal memuat" });
  }
});

// Simpan satu permainan
app.post("/api/plays", async (req, res) => {
  const { id, decisions, integrity, relation, outcome, history } = req.body || {};
  if (
    !UUID.test(id || "") ||
    !isInt(decisions, 0, 100000) ||
    !isInt(integrity, 0, 100) ||
    !isInt(relation, 0, 100) ||
    !OUTCOMES.includes(outcome) ||
    !Array.isArray(history) ||
    history.length > 100
  ) {
    return res.status(400).json({ ok: false, error: "Data tidak valid" });
  }
  try {
    await pool.query(
      `insert into plays (id, decisions, integrity, relation, outcome, history)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (id) do nothing`,
      [id, decisions, integrity, relation, outcome, JSON.stringify(history)]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ ok: false, error: "Gagal menyimpan" });
  }
});

// Simpan umpan balik
app.post("/api/feedback", async (req, res) => {
  const { play_id, rating, comment } = req.body || {};
  const text = typeof comment === "string" ? comment.trim().slice(0, 500) : null;
  if (!UUID.test(play_id || "") || !isInt(rating, 1, 5)) {
    return res.status(400).json({ ok: false, error: "Data tidak valid" });
  }
  try {
    await pool.query(
      "insert into feedback (play_id, rating, comment) values ($1, $2, $3)",
      [play_id, rating, text || null]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ ok: false, error: "Gagal menyimpan" });
  }
});

// Statistik gabungan (tanpa data individu)
app.get("/api/stats", async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      select
        (select count(*)::int from plays)                                   as total,
        (select count(*)::int from plays where outcome <> 'selesai')        as lost,
        (select round(avg(integrity), 1)::float from plays)                 as avg_integrity,
        (select round(avg(relation), 1)::float from plays)                  as avg_relation,
        (select round(avg(decisions), 1)::float from plays)                 as avg_decisions,
        (select count(*)::int from feedback)                                as feedback_count,
        (select round(avg(rating), 2)::float from feedback)                 as avg_rating
    `);
    res.json(rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ ok: false, error: "Gagal memuat" });
  }
});

// Lokal: jalankan server. Di Vercel: cukup export app.
if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Backend jalan di http://localhost:${PORT}`));
}

export default app;
