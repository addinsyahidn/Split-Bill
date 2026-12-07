export function ClassroomBg() {
  return (
    <svg
      className="room"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* dinding dan lantai */}
      <rect x="0" y="0" width="1200" height="800" fill="#efe3c8" />
      <rect x="0" y="440" width="1200" height="120" fill="#e2d2ad" />
      <rect x="0" y="556" width="1200" height="10" fill="#8b5a2b" />
      <rect x="0" y="566" width="1200" height="234" fill="#b88a5b" />
      {[600, 640, 680, 720, 760].map((y) => (
        <line key={y} x1="0" x2="1200" y1={y} y2={y} stroke="#a67848" strokeWidth="2" />
      ))}

      {/* jendela */}
      <rect x="880" y="140" width="250" height="220" rx="6" fill="#bfe3f5" stroke="#8b5a2b" strokeWidth="10" />
      <line x1="1005" y1="140" x2="1005" y2="360" stroke="#8b5a2b" strokeWidth="8" />
      <line x1="880" y1="250" x2="1130" y2="250" stroke="#8b5a2b" strokeWidth="8" />
      <ellipse cx="950" cy="195" rx="34" ry="14" fill="#fff" opacity=".9" />
      <ellipse cx="1070" cy="300" rx="30" ry="12" fill="#fff" opacity=".9" />

      {/* jam dinding */}
      <circle cx="1005" cy="70" r="38" fill="#fff" stroke="#5b4636" strokeWidth="6" />
      <line x1="1005" y1="70" x2="1005" y2="46" stroke="#333" strokeWidth="4" strokeLinecap="round" />
      <line x1="1005" y1="70" x2="1024" y2="78" stroke="#333" strokeWidth="3" strokeLinecap="round" />

      {/* meja kiri */}
      <rect x="20" y="610" width="300" height="18" fill="#8b5a2b" />
      <rect x="40" y="628" width="12" height="130" fill="#6d4420" />
      <rect x="288" y="628" width="12" height="130" fill="#6d4420" />
      <rect x="70" y="580" width="60" height="30" fill="#d9534f" />
      <rect x="135" y="590" width="50" height="20" fill="#5b8def" />

      {/* meja kanan */}
      <rect x="880" y="610" width="300" height="18" fill="#8b5a2b" />
      <rect x="900" y="628" width="12" height="130" fill="#6d4420" />
      <rect x="1148" y="628" width="12" height="130" fill="#6d4420" />
      <rect x="1000" y="585" width="50" height="25" fill="#f0ad4e" />
      <rect x="1060" y="595" width="60" height="15" fill="#5cb85c" />
    </svg>
  );
}

const sign = (n) => (n >= 0 ? "+" : "") + n;

export function Scoreboard({ integrity, relation, decisions, last }) {
  return (
    <aside className="scoreboard">
      <h3>Papan Skor</h3>
      <ChalkBar label="Integritas" value={integrity} cls="int" />
      <ChalkBar label="Relasi" value={relation} cls="rel" />
      <p className="board-note">Keputusan: {decisions}</p>
      {last && (
        <div className="board-last">
          <b>{last.title}</b>
          <p>{last.choice.feedback}</p>
          <p>
            Integritas {sign(last.choice.integrity)} · Relasi {sign(last.choice.relation)}
          </p>
        </div>
      )}
    </aside>
  );
}

// Papan tulis di menu awal (hanya tampil di layar lebar): 5 skor teratas.
export function TopBoard({ scores }) {
  const top = scores.slice(0, 5);
  return (
    <aside className="scoreboard menu-board">
      <h3>Top Score</h3>
      {top.length === 0 ? (
        <p className="board-note">Belum ada skor. Jadilah yang pertama!</p>
      ) : (
        <ol className="board-rank">
          {top.map((e, i) => (
            <li key={e.id}>
              <span>
                {i + 1}. {e.name}
              </span>
              <b>{e.score}</b>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}

function ChalkBar({ label, value, cls }) {
  return (
    <div className="chalk-bar">
      <span>{label}: {value}</span>
      <div className="chalk-track">
        <div
          className={"chalk-fill " + cls + (value <= 20 ? " low" : "")}
          style={{ width: value + "%" }}
        />
      </div>
    </div>
  );
}
