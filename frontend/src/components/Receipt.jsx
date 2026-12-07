import { useState } from "react";
import { getMode } from "../lib/modes";

const SHOW = 8; // hanya tampilkan keputusan terakhir
const sign = (n) => (n >= 0 ? "+" : "") + n;

function reflectIntegrity(v) {
  if (v >= 70) return "Kamu cukup konsisten menjaga kejujuran, bahkan saat itu tidak mudah.";
  if (v >= 40) return "Ada keputusan yang kamu ambil demi kepraktisan. Coba renungkan lagi apa dampaknya.";
  return "Banyak kompromi etika. Hal kecil yang dianggap wajar bisa mengikis integritasmu.";
}

function reflectRelation(v) {
  if (v >= 70) return "Hubunganmu dengan teman tetap hangat dan saling percaya.";
  if (v >= 40) return "Hubunganmu cukup terjaga, tapi ada yang mungkin terasa renggang.";
  return "Kamu mungkin kehilangan kepercayaan dari orang di sekitarmu.";
}

function reflectLoss(lost) {
  if (lost.integrity && lost.relation) {
    return "Integritas dan relasimu sama-sama habis. Kamu kehilangan kepercayaan dari dirimu sendiri dan dari orang di sekitarmu.";
  }
  if (lost.integrity) {
    return "Integritasmu habis. Terlalu banyak jalan pintas membuatmu sulit dipercaya, bahkan oleh dirimu sendiri.";
  }
  return "Relasimu habis. Kamu jadi anti sosial: teman-temanmu menjauh karena perasaan mereka terlalu sering diabaikan.";
}

function FeedbackForm({ onSubmit }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent | error

  async function send() {
    if (!rating || state === "sending") return;
    setState("sending");
    const ok = await onSubmit(rating, comment);
    setState(ok ? "sent" : "error");
  }

  if (state === "sent") {
    return <p className="center small fb">Terima kasih atas umpan balikmu! 🙏</p>;
  }

  return (
    <div className="fb">
      <p className="small">Seberapa membantu simulasi ini melatih kejujuranmu? (anonim)</p>
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={n <= rating ? "on" : ""}
            onClick={() => setRating(n)}
            aria-label={`${n} bintang`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={300}
        rows={2}
        placeholder="Kesan atau saran (opsional)"
      />
      <button type="button" className="secondary" onClick={send} disabled={!rating || state === "sending"}>
        {state === "sending" ? "Mengirim..." : "Kirim umpan balik"}
      </button>
      {state === "error" && <p className="small err">Gagal mengirim. Coba lagi nanti.</p>}
    </div>
  );
}

export default function Receipt({
  integrity, relation, history, lost, final, mode = "normal", playerName, result,
  canFeedback, onFeedback, onClose, onRestart, onMenu,
}) {
  const isLost = Boolean(lost);
  const locked = Boolean(final) || isLost;
  const modeCfg = getMode(mode);
  const shownHistory = history.slice(-SHOW);
  const hidden = history.length - shownHistory.length;

  return (
    <div className="modal-backdrop" onClick={locked ? undefined : onClose}>
      <div
        className="receipt"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {!locked && (
          <button className="close" onClick={onClose} aria-label="Tutup">✕</button>
        )}
        <h2>STRUK ETIKA</h2>
        <p className="center">Split Bill · Kel. 12</p>
        <p className="center small">
          Pemain: {playerName}
          {mode !== "normal" ? ` · ${modeCfg.icon} ${modeCfg.label}` : ""}
        </p>
        <div className={"stamp " + (isLost ? "lose" : "win")}>
          {isLost ? "KALAH" : "BERTAHAN"}
        </div>
        <p>--------------------------</p>
        <p className="center small">Total keputusan: {history.length}</p>
        {hidden > 0 && <p className="note">+ {hidden} keputusan sebelumnya</p>}
        <div className="row head"><span>Kasus</span><span>Int / Rel</span></div>
        {shownHistory.map((h, i) => (
          <div key={i} className="case">
            <div className="row">
              <span>{h.title}</span>
              <span>{sign(h.choice.integrity)} / {sign(h.choice.relation)}</span>
            </div>
            <p className="note">{h.choice.feedback}</p>
          </div>
        ))}
        <p>--------------------------</p>
        <div className="row"><b>Integritas</b><b>{integrity}</b></div>
        <div className="row"><b>Relasi</b><b>{relation}</b></div>
        {result && (
          <>
            <p>--------------------------</p>
            <p className="center small">SKOR AKHIR</p>
            <p className="score-big">{result.score}</p>
            {result.rank === 1 ? (
              <p className="record">🏆 REKOR BARU! 🏆</p>
            ) : result.rank > 0 ? (
              <p className="center small">Peringkat #{result.rank} di Top Score</p>
            ) : (
              <p className="center small muted">Belum masuk Top Score</p>
            )}
            {isLost && <p className="note center">Kalah: skor dibagi dua.</p>}
            {result.newBadges && result.newBadges.length > 0 && (
              <div className="new-badges">
                <b>🏅 Lencana baru terbuka!</b>
                {result.newBadges.map((b) => (
                  <span key={b.id}>{b.icon} {b.title}</span>
                ))}
              </div>
            )}
          </>
        )}
        <p>--------------------------</p>
        {isLost ? (
          <p className="reflect">{reflectLoss(lost)}</p>
        ) : (
          <>
            <p className="reflect">{reflectIntegrity(integrity)}</p>
            <p className="reflect">{reflectRelation(relation)}</p>
          </>
        )}
        <p>--------------------------</p>
        <p className="center small">Screenshot struk ini dan bagikan ke temanmu!</p>

        {canFeedback && <FeedbackForm onSubmit={onFeedback} />}

        <button className="primary" onClick={onRestart}>
          {isLost ? "Coba lagi" : "Main lagi"}
        </button>
        <button className="secondary menu-back" onClick={onMenu}>
          🏠 Kembali ke Menu
        </button>
      </div>
    </div>
  );
}
