import { buildItems, isComplete } from "../data/scenarios";
import { dayShort } from "../lib/dates";
import { dbEnabled } from "../lib/api";
import Avatar from "./Avatar";

function getInfo(c, scenes, done, flags) {
  const mine = scenes.filter((s) => s.chat === c.id);
  const visible = Boolean(c.decor) || mine.length > 0;
  const unread = mine.some((s) => !isComplete(s, done));
  const lastScene = mine[mine.length - 1];

  let last;
  let when;
  if (lastScene) {
    last = buildItems(lastScene, done[lastScene.id] || [], flags).at(-1);
    when = dayShort(lastScene.day);
  } else {
    last = c.before.at(-1);
    when = dayShort(-1);
  }

  let preview = "";
  if (last) {
    if (last.me) preview = "Kamu: " + last.text;
    else if (c.type === "group" && last.from) preview = last.from + ": " + last.text;
    else preview = last.text;
  }
  return { visible, unread, preview, when, lastId: lastScene ? lastScene.id : -1 };
}

export default function ChatList({
  contacts,
  scenes, done, flags, onOpen, decisions, maxDecisions, canEnd, onReceipt, onStats, onMenu, playerName,
}) {
  const rows = contacts
    .map((c) => ({ c, ...getInfo(c, scenes, done, flags) }))
    .filter((r) => r.visible)
    // yang belum dibalas di atas, lalu yang terbaru
    .sort((a, b) => Number(b.unread) - Number(a.unread) || b.lastId - a.lastId);

  return (
    <div className="inbox">
      <div className="side-head">
        <div>
          <strong>Split Bill</strong>
          <small>
            {playerName} · {maxDecisions ? `${decisions}/${maxDecisions} keputusan` : `${decisions} keputusan diambil`}
          </small>
        </div>
        <div className="head-actions">
          {dbEnabled && (
            <button className="icon-btn" onClick={onStats} aria-label="Statistik pemain">
              📊
            </button>
          )}
          <button className="icon-btn" onClick={onMenu} aria-label="Kembali ke menu" title="Menu">
            🏠
          </button>
        </div>
      </div>

      <div className="list">
        {rows.map(({ c, unread, preview, when }) => (
          <button key={c.id} className="item" onClick={() => onOpen(c.id)}>
            <Avatar contact={c} size={46} />
            <div className="info">
              <div className="name">{c.name}</div>
              <div className="preview">{preview}</div>
            </div>
            <div className="meta">
              <span className={"when" + (unread ? " unread" : "")}>{when}</span>
              {unread && <span className="badge">1</span>}
            </div>
          </button>
        ))}
      </div>

      {canEnd && (
        <button className="receipt-btn" onClick={onReceipt}>
          🧾 Akhiri &amp; lihat Struk
        </button>
      )}
    </div>
  );
}
