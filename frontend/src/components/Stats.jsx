import { useEffect, useState } from "react";
import { fetchStats } from "../lib/api";

// Statistik gabungan dari database (tanpa data individu).
export default function Stats({ onClose }) {
  const [stats, setStats] = useState(undefined); // undefined = memuat, null = gagal

  useEffect(() => {
    let alive = true;
    fetchStats().then((s) => {
      if (alive) setStats(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  const rows = stats
    ? [
        ["Pemain selesai", stats.total],
        ["Berakhir kalah", stats.lost],
        ["Rata-rata Integritas", stats.avg_integrity ?? "-"],
        ["Rata-rata Relasi", stats.avg_relation ?? "-"],
        ["Rata-rata keputusan", stats.avg_decisions ?? "-"],
        ["Pengisi umpan balik", stats.feedback_count],
        ["Rating rata-rata", stats.avg_rating ?? "-"],
      ]
    : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="stats" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Tutup">✕</button>
        <h2>Statistik Pemain</h2>
        {stats === undefined && <p className="small">Memuat...</p>}
        {stats === null && <p className="small">Statistik belum bisa dimuat.</p>}
        {stats && (
          <div className="grid">
            {rows.map(([label, value]) => (
              <div key={label} className="cell">
                <b>{value}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}
        <p className="small muted">Data anonim dari semua pemain yang menyelesaikan permainan.</p>
      </div>
    </div>
  );
}
