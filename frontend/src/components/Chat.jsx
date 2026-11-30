import { useEffect, useRef, useState } from "react";
import { buildItems, currentChoices, isComplete } from "../data/scenarios";
import { clock, dayLong } from "../lib/dates";
import Avatar from "./Avatar";

const BEFORE_DAY = -1; // obrolan lama: Jumat sebelum hari pertama
const BEFORE_AT = 20 * 60 + 10; // 20.10
const STEP = 2; // jarak menit antar gelembung

function senderColor(name) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 55% 38%)`;
}

function Bubble({ m, isGroup, time }) {
  if (m.system) return <div className="sys">{m.text}</div>;
  if (m.me) {
    return (
      <div className="bubble me">
        {m.text}
        <span className="time">{time} <i className="ticks">✓✓</i></span>
      </div>
    );
  }
  return (
    <div className="bubble them">
      {isGroup && m.from && (
        <span className="sender" style={{ color: senderColor(m.from) }}>
          {m.from}
        </span>
      )}
      {m.text}
      <span className="time">{time}</span>
    </div>
  );
}

export default function Chat({ contact, scenes, done, flags, seen, onSeen, onChoose, onBack }) {
  const isGroup = contact.type === "group";

  // Foto kondisi saat chat dibuka: kejadian yang sudah selesai & yang sedang berjalan
  const [snap] = useState(() => {
    const mine = scenes.filter((s) => s.chat === contact.id);
    const doneList = mine
      .filter((s) => isComplete(s, done))
      .map((s) => ({ scene: s, path: done[s.id] }));
    const act = mine.find((s) => !isComplete(s, done)) || null;
    const base = act ? done[act.id] || [] : [];
    const full = act && base.length > 0 ? buildItems(act, base, flags).length : 0;
    return {
      doneList,
      active: act ? { scene: act, base } : null,
      // pesan yang sudah pernah tampil (atau kejadian yang sudah setengah jalan) langsung muncul
      initShown: act ? Math.max(seen[act.id] || 0, full) : 0,
    };
  });
  const { doneList, active, initShown } = snap;

  const [live, setLive] = useState([]); // pilihan yang diambil selama chat ini terbuka
  const [shown, setShown] = useState(initShown);
  const bottomRef = useRef(null);

  const path = active ? [...active.base, ...live] : [];
  const items = active ? buildItems(active.scene, path, flags) : [];
  const total = items.length;
  const typing = Boolean(active) && shown < total;
  const choices = active && shown >= total ? currentChoices(active.scene, path) : [];

  // Catat berapa pesan yang sudah terlihat, supaya tidak mengetik ulang saat chat dibuka lagi
  useEffect(() => {
    if (active) onSeen(active.scene.id, shown);
  }, [active, shown, onSeen]);

  // Pesan muncul satu per satu
  useEffect(() => {
    if (!active || shown >= total) return;
    const t = setTimeout(() => setShown((s) => s + 1), 1200);
    return () => clearTimeout(t);
  }, [active, shown, total]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [shown, live.length]);

  function pick(choice) {
    if (!active || shown < total) return;
    setLive((l) => [...l, choice]);
    setShown(total + 1); // balasan kita langsung tampil
    onChoose(active.scene, choice);
  }

  const nextSender = items[shown]?.from;
  const subtitle = typing
    ? isGroup && nextSender
      ? `${nextSender} sedang mengetik...`
      : "sedang mengetik..."
    : isGroup
    ? (contact.members || []).join(", ")
    : "online";

  const activeNeedsPill =
    active &&
    (doneList.length === 0 ||
      dayLong(doneList[doneList.length - 1].scene.day) !== dayLong(active.scene.day));

  return (
    <div className="chat">
      <header className="header">
        <button className="back" onClick={onBack} aria-label="Kembali">←</button>
        <Avatar contact={contact} size={38} />
        <div className="head-text">
          <strong>{contact.name}</strong>
          <small>{subtitle}</small>
        </div>
      </header>

      <div className="messages">
        {/* Obrolan lama */}
        <div className="sys">{dayLong(BEFORE_DAY)}</div>
        {contact.before.map((m, i) => (
          <Bubble key={"b" + i} m={m} isGroup={isGroup} time={clock(BEFORE_AT + i * STEP)} />
        ))}

        {/* Kejadian yang sudah selesai (riwayat) */}
        {doneList.map(({ scene, path: p }, idx) => (
          <div key={scene.id}>
            {(idx === 0 || dayLong(doneList[idx - 1].scene.day) !== dayLong(scene.day)) && (
              <div className="sys">{dayLong(scene.day)}</div>
            )}
            {buildItems(scene, p, flags).map((m, i) => (
              <Bubble key={i} m={m} isGroup={isGroup} time={clock(scene.at + i * STEP)} />
            ))}
          </div>
        ))}

        {/* Kejadian yang sedang berjalan */}
        {active && (
          <div>
            {activeNeedsPill && <div className="sys">{dayLong(active.scene.day)}</div>}
            {items.slice(0, shown).map((m, i) => (
              <Bubble
                key={i}
                m={m}
                isGroup={isGroup}
                time={clock(active.scene.at + i * STEP)}
              />
            ))}
          </div>
        )}

        {typing && (
          <div className="bubble them typing"><span /><span /><span /></div>
        )}

        <div ref={bottomRef} />
      </div>

      {choices.length > 0 && (
        <div className="choices">
          {choices.map((c, i) => (
            <button key={i} onClick={() => pick(c)}>{c.text}</button>
          ))}
        </div>
      )}
    </div>
  );
}