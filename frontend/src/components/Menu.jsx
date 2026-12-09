import { useState } from "react";
import { dbEnabled } from "../lib/api";
import { MAX_SCORES } from "../lib/scores";
import { MODES, getMode } from "../lib/modes";
import { BADGES } from "../lib/achievements";
import { playSound } from "../lib/prefs";
import Stats from "./Stats";

const MEDALS = ["🥇", "🥈", "🥉"];
const sign = (n) => (n >= 0 ? "+" : "") + n;
const fmtDate = (t) =>
  new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

// Daftar anggota Kelompok 12 (silakan ganti dengan nama anggota asli)
const TEAM_MEMBERS = [
  "Anggota 1",
  "Anggota 2",
  "Anggota 3",
  "Anggota 4",
  "Anggota 5",
];

// Layar menu sebelum permainan dimulai (tampil di dalam bingkai HP).
export default function Menu({
  ready,
  name,
  onNameChange,
  mode,
  onModeChange,
  scores,
  receipts,
  badges,
  prefs,
  onPrefsChange,
  canContinue,
  onContinue,
  onNewGame,
  onClearScores,
  onClearReceipts,
  onClearBadges,
}) {
  const [view, setView] = useState("home"); // home | howto | top | badges | history | settings | about
  const [showStats, setShowStats] = useState(false);

  if (view === "howto") return <HowTo onBack={() => setView("home")} />;
  if (view === "top") {
    return <TopScore scores={scores} onClear={onClearScores} onBack={() => setView("home")} />;
  }
  if (view === "badges") {
    return <BadgesPage unlocked={badges} onClear={onClearBadges} onBack={() => setView("home")} />;
  }
  if (view === "history") {
    return <HistoryPage receipts={receipts} onClear={onClearReceipts} onBack={() => setView("home")} />;
  }
  if (view === "settings") {
    return <SettingsPage prefs={prefs} onChange={onPrefsChange} onBack={() => setView("home")} />;
  }
  if (view === "about") return <AboutPage onBack={() => setView("home")} />;

  const best = scores[0];
  const currentMode = getMode(mode);

  return (
    <div className="menu">
      <div className="menu-hero">
        <div className="menu-logo" aria-hidden="true">🧾</div>
        <h1>Split Bill</h1>
        <p>Simulasi kejujuran di grup chat kampus</p>
      </div>

      <div className="menu-card">
        <label className="menu-label">
          Nama pemain
          <input
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            maxLength={20}
            placeholder="Tulis namamu..."
            autoComplete="off"
          />
        </label>

        <div className="mode-box">
          <span className="menu-label-txt">Mode permainan</span>
          <div className="mode-pills" role="radiogroup" aria-label="Pilih mode permainan">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                className={"mode-pill" + (mode === m.id ? " on" : "")}
                onClick={() => onModeChange(m.id)}
              >
                <span>{m.icon}</span> {m.label}
              </button>
            ))}
          </div>
          <small className="mode-desc">{currentMode.desc}</small>
        </div>

        {best && (
          <button className="menu-best" onClick={() => setView("top")}>
            <span>🏆</span>
            <span>
              Skor tertinggi: <b>{best.score}</b> oleh <b>{best.name}</b>
            </span>
          </button>
        )}

        {canContinue && (
          <button className="menu-btn main" onClick={onContinue}>
            ▶ Lanjutkan
          </button>
        )}
        <button
          className={"menu-btn " + (canContinue ? "alt" : "main")}
          onClick={onNewGame}
          disabled={!ready}
        >
          {!ready ? "Memuat cerita..." : canContinue ? "↻ Main Baru" : "▶ Mulai Main"}
        </button>

        <div className="menu-nav">
          <button className="menu-btn" onClick={() => setView("top")}>
            <span>🏆</span> Top Score <span className="chev">›</span>
          </button>
          <button className="menu-btn" onClick={() => setView("badges")}>
            <span>🏅</span> Lencana
            <span className="count-pill">{badges.length}/{BADGES.length}</span>
            <span className="chev">›</span>
          </button>
          <button className="menu-btn" onClick={() => setView("history")}>
            <span>🧾</span> Riwayat Struk
            {receipts.length > 0 && <span className="count-pill">{receipts.length}</span>}
            <span className="chev">›</span>
          </button>
          <button className="menu-btn" onClick={() => setView("howto")}>
            <span>📖</span> Cara Bermain <span className="chev">›</span>
          </button>
          <button className="menu-btn" onClick={() => setView("settings")}>
            <span>⚙️</span> Pengaturan <span className="chev">›</span>
          </button>
          {dbEnabled && (
            <button className="menu-btn" onClick={() => setShowStats(true)}>
              <span>📊</span> Statistik Pemain <span className="chev">›</span>
            </button>
          )}
          <button className="menu-btn" onClick={() => setView("about")}>
            <span>ℹ️</span> Tentang &amp; Kredit <span className="chev">›</span>
          </button>
        </div>
      </div>

      <p className="menu-foot">Kelompok 12 · Split Bill</p>
      {showStats && <Stats onClose={() => setShowStats(false)} />}
    </div>
  );
}

function PageHeader({ title, subtitle, onBack }) {
  return (
    <div className="header">
      <button className="back" onClick={onBack} aria-label="Kembali">←</button>
      <div className="head-text">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </div>
    </div>
  );
}

function HowTo({ onBack }) {
  return (
    <div className="menu-page">
      <PageHeader title="Cara Bermain" subtitle="Baca dulu sebelum mulai" onBack={onBack} />
      <div className="menu-content howto">
        <ol>
          <li>Kamu adalah mahasiswa yang menerima chat dari teman, grup, mama, dosen, dan senior.</li>
          <li>Buka chat yang belum dibalas, lalu pilih balasanmu.</li>
          <li>
            Setiap pilihan mengubah dua nilai:
            <div className="howto-pills">
              <span className="pill int">Etika = kejujuran &amp; tanggung jawab</span>
              <span className="pill rel">Relasi = hubungan</span>
            </div>
          </li>
          <li>Jika salah satu nilai mencapai <b>0</b>, kamu kalah.</li>
          <li>
            Di mode <b>Normal</b> &amp; <b>Sulit</b>, kamu boleh mengakhiri permainan setelah 6 keputusan.
            Di mode <b>Tantangan 10</b>, permainan selesai otomatis setelah 10 keputusan.
          </li>
        </ol>
        <div className="formula">
          <b>Rumus skor</b>
          <p>(Etika + Relasi + 5 × keputusan) × bonus mode</p>
          <small>Mode Sulit bonus 1.25×. Kalah = skor dibagi dua.</small>
        </div>
        <button className="primary" onClick={onBack}>Mengerti</button>
      </div>
    </div>
  );
}

function TopScore({ scores, onClear, onBack }) {
  function clear() {
    if (window.confirm("Hapus semua Top Score di perangkat ini?")) onClear();
  }

  return (
    <div className="menu-page">
      <PageHeader
        title="Top Score"
        subtitle={`${MAX_SCORES} skor terbaik di perangkat ini`}
        onBack={onBack}
      />
      <div className="menu-content">
        {scores.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🏆</div>
            <p>Belum ada skor.</p>
            <small>Selesaikan satu permainan untuk masuk papan skor!</small>
          </div>
        ) : (
          <>
            <ol className="top-list">
              {scores.map((e, i) => {
                const m = e.mode && e.mode !== "normal" ? getMode(e.mode) : null;
                return (
                  <li key={e.id} className={"top-row" + (i === 0 ? " first" : "")}>
                    <span className="rank">{MEDALS[i] || i + 1}</span>
                    <div className="who">
                      <b>
                        {e.name}
                        {m && <span className="mode-tag">{m.icon} {m.label}</span>}
                      </b>
                      <small>
                        Etika {e.integrity} · Relasi {e.relation} · {e.decisions} keputusan
                        {e.lost ? " · kalah" : ""}
                      </small>
                      <small>{fmtDate(e.date)}</small>
                    </div>
                    <span className="pts">{e.score}</span>
                  </li>
                );
              })}
            </ol>
            <button className="danger-link" onClick={clear}>Hapus semua skor</button>
          </>
        )}
      </div>
    </div>
  );
}

function BadgesPage({ unlocked, onClear, onBack }) {
  const set = new Set(unlocked);
  function clear() {
    if (window.confirm("Reset semua lencana di perangkat ini?")) onClear();
  }

  return (
    <div className="menu-page">
      <PageHeader
        title="Lencana"
        subtitle={`${unlocked.length} dari ${BADGES.length} terbuka`}
        onBack={onBack}
      />
      <div className="menu-content">
        <div className="badge-grid">
          {BADGES.map((b) => {
            const on = set.has(b.id);
            return (
              <div key={b.id} className={"badge-card" + (on ? " on" : "")}>
                <div className="badge-icon">{on ? b.icon : "🔒"}</div>
                <b>{b.title}</b>
                <small>{b.desc}</small>
              </div>
            );
          })}
        </div>
        {unlocked.length > 0 && (
          <button className="danger-link" onClick={clear}>Reset lencana</button>
        )}
      </div>
    </div>
  );
}

function HistoryPage({ receipts, onClear, onBack }) {
  const [openId, setOpenId] = useState(null);

  function clear() {
    if (window.confirm("Hapus semua riwayat struk di perangkat ini?")) {
      setOpenId(null);
      onClear();
    }
  }

  return (
    <div className="menu-page">
      <PageHeader
        title="Riwayat Struk"
        subtitle={`${receipts.length} permainan terakhir`}
        onBack={onBack}
      />
      <div className="menu-content">
        {receipts.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🧾</div>
            <p>Belum ada riwayat struk.</p>
            <small>Struk yang kamu lihat di akhir permainan akan tersimpan di sini.</small>
          </div>
        ) : (
          <>
            <div className="hist-list">
              {receipts.map((r) => {
                const isOpen = openId === r.id;
                const m = getMode(r.mode || "normal");
                return (
                  <div key={r.id} className="hist-card">
                    <button
                      type="button"
                      className="hist-head"
                      onClick={() => setOpenId(isOpen ? null : r.id)}
                    >
                      <div className="hist-info">
                        <b>
                          {r.name}
                          <span className={"status-tag " + (r.lost ? "lose" : "win")}>
                            {r.lost ? "KALAH" : "BERTAHAN"}
                          </span>
                        </b>
                        <small>
                          {m.icon} {m.label} · Etika {r.integrity} · Relasi {r.relation} · {r.decisions} keputusan
                        </small>
                        <small>{fmtDate(r.date)}</small>
                      </div>
                      <span className="hist-pts">{r.score}</span>
                    </button>

                    {isOpen && (
                      <div className="hist-body">
                        <div className="row head"><span>Kasus</span><span>Etika / Relasi</span></div>
                        {(r.history || []).map((h, i) => (
                          <div key={i} className="case">
                            <div className="row">
                              <span>{h.title}</span>
                              <span>{sign(h.integrity)} / {sign(h.relation)}</span>
                            </div>
                            {h.feedback && <p className="note">{h.feedback}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <button className="danger-link" onClick={clear}>Hapus riwayat struk</button>
          </>
        )}
      </div>
    </div>
  );
}

function SettingsPage({ prefs, onChange, onBack }) {
  function toggle(key) {
    const next = { ...prefs, [key]: !prefs[key] };
    onChange(next);
    if (key === "sound" && next.sound) playSound("incoming", true);
  }

  return (
    <div className="menu-page">
      <PageHeader title="Pengaturan" subtitle="Suara & tampilan" onBack={onBack} />
      <div className="menu-content settings">
        <div className="set-row">
          <div>
            <b>🔊 Suara Notifikasi</b>
            <small>Bunyi lembut saat memilih balasan &amp; struk keluar</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.sound}
            className={"toggle" + (prefs.sound ? " on" : "")}
            onClick={() => toggle("sound")}
          >
            <span />
          </button>
        </div>

        <div className="set-row">
          <div>
            <b>🌙 Mode Gelap (Dark Mode)</b>
            <small>Tampilan gelap ala WhatsApp Dark di layar HP</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.dark}
            className={"toggle" + (prefs.dark ? " on" : "")}
            onClick={() => toggle("dark")}
          >
            <span />
          </button>
        </div>

        {prefs.sound && (
          <button
            type="button"
            className="secondary"
            style={{ marginTop: 12 }}
            onClick={() => playSound("incoming", true)}
          >
            🔔 Tes Suara Notifikasi
          </button>
        )}
      </div>
    </div>
  );
}

function AboutPage({ onBack }) {
  return (
    <div className="menu-page">
      <PageHeader title="Tentang & Kredit" subtitle="Split Bill · Kelompok 12" onBack={onBack} />
      <div className="menu-content about">
        <div className="about-hero">
          <div className="about-icon">🧾</div>
          <h3>Split Bill</h3>
          <p>
            Game simulasi percakapan interaktif tentang dilema etika, kejujuran, dan pertemanan
            di kehidupan kampus sehari-hari.
          </p>
        </div>

        <div className="about-box">
          <b>👥 Kelompok 12</b>
          <ul>
            {TEAM_MEMBERS.map((member, i) => (
              <li key={i}>{member}</li>
            ))}
          </ul>
          <small className="muted">
            Daftar nama anggota bisa diubah di <code>TEAM_MEMBERS</code> pada file <code>Menu.jsx</code>.
          </small>
        </div>

        <div className="about-box">
          <b>🎯 Tujuan Simulasi</b>
          <p>
            Melatih pengambilan keputusan yang seimbang antara menjaga <b>Etika</b> (kejujuran &amp; tanggung jawab)
            dan merawat <b>Relasi</b> (hubungan sosial).
          </p>
        </div>

        <button className="primary" onClick={onBack}>Kembali</button>
      </div>
    </div>
  );
}
