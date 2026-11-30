import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import { loadContent } from "./lib/content";
import { fillEvents } from "./data/generator";
import { newId, dbEnabled, savePlay, saveFeedback } from "./lib/api";
import ChatList from "./components/ChatList";
import Chat from "./components/Chat";
import Receipt from "./components/Receipt";
import Stats from "./components/Stats";
import { ClassroomBg, Scoreboard } from "./components/Classroom";

const EMPTY_GAME = { generated: [], eventNo: 0, recent: [] };
const MIN_END = 6; // minimal keputusan sebelum boleh mengakhiri
const clamp = (n) => Math.max(0, Math.min(100, n));

const initGame = (content) =>
  fillEvents({ game: EMPTY_GAME, done: {}, flags: {}, ...content });

export default function App() {
  const [content, setContent] = useState(null); // { contacts, templates }
  const [game, setGame] = useState(null);

  useEffect(() => {
    let alive = true;
    loadContent().then((c) => {
      if (!alive) return;
      setContent(c);
      setGame(initGame(c));
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!content || !game) {
    return (
      <div className="stage">
        <ClassroomBg />
        <div className="phone loading">Memuat cerita...</div>
      </div>
    );
  }
  return <Game content={content} game={game} setGame={setGame} />;
}

function Game({ content, game, setGame }) {
  const { contacts, templates } = content;
  const [activeId, setActiveId] = useState(null);
  const [integrity, setIntegrity] = useState(70);
  const [relation, setRelation] = useState(70);
  const [flags, setFlags] = useState({});
  const [done, setDone] = useState({});
  const [history, setHistory] = useState([]);
  const [last, setLast] = useState(null);
  const [lost, setLost] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [autoShown, setAutoShown] = useState(false);
  const [playId, setPlayId] = useState(newId);
  const [saved, setSaved] = useState(false);
  const savedRef = useRef(false);
  const [seen, setSeen] = useState({}); // idKejadian -> jumlah pesan yang sudah tampil
  const markSeen = useCallback(
    (id, n) => setSeen((m) => (m[id] === n ? m : { ...m, [id]: n })),
    []
  );

  function handleChoose(scene, choice) {
    const ni = clamp(integrity + choice.integrity);
    const nr = clamp(relation + choice.relation);
    const picks = done[scene.id] || [];
    const title = scene.title + (picks.length > 0 ? " (lanjutan)" : "");

    setIntegrity(ni);
    setRelation(nr);
    if (choice.flag) setFlags((f) => ({ ...f, [choice.flag]: true }));
    setDone((d) => ({ ...d, [scene.id]: [...(d[scene.id] || []), choice] }));
    setHistory((h) => [...h, { title, choice }]);
    setLast({ title, choice });
    if (ni === 0 || nr === 0) setLost({ integrity: ni === 0, relation: nr === 0 });
  }

  function openReceipt() {
    setShowReceipt(true);
    if (dbEnabled && !savedRef.current) {
      savedRef.current = true;
      const outcome = !lost
        ? "selesai"
        : lost.integrity && lost.relation
        ? "kalah_keduanya"
        : lost.integrity
        ? "kalah_integritas"
        : "kalah_relasi";
      savePlay({
        id: playId,
        decisions: history.length,
        integrity,
        relation,
        outcome,
        history: history.slice(0, 100).map((h) => ({
          title: h.title,
          integrity: h.choice.integrity,
          relation: h.choice.relation,
        })),
      }).then((ok) => {
        if (ok) setSaved(true);
        else savedRef.current = false;
      });
    }
  }

  function goBack() {
    setActiveId(null);
    if (lost && !autoShown) {
      setAutoShown(true);
      openReceipt();
      return;
    }
    setGame((g) => fillEvents({ game: g, done, flags, contacts, templates }));
  }

  function restart() {
    setActiveId(null);
    setIntegrity(70);
    setRelation(70);
    setFlags({});
    setDone({});
    setSeen({});
    setHistory([]);
    setLast(null);
    setLost(null);
    setShowReceipt(false);
    setAutoShown(false);
    setGame(initGame(content));
    setPlayId(newId());
    setSaved(false);
    savedRef.current = false;
  }

  const contact = contacts.find((c) => c.id === activeId);

  return (
    <div className="stage">
      <ClassroomBg />
      <Scoreboard
        integrity={integrity}
        relation={relation}
        decisions={history.length}
        last={last}
      />
      <div className="phone">
        {contact ? (
          <Chat
            key={contact.id}
            contact={contact}
            scenes={game.generated}
            done={done}
            flags={flags}
            seen={seen}
            onSeen={markSeen}
            onChoose={handleChoose}
            onBack={goBack}
          />
        ) : (
          <ChatList
            contacts={contacts}
            scenes={game.generated}
            done={done}
            flags={flags}
            onOpen={setActiveId}
            decisions={history.length}
            canEnd={history.length >= MIN_END}
            onReceipt={openReceipt}
            onStats={() => setShowStats(true)}
          />
        )}

        {showReceipt && (
          <Receipt
            integrity={integrity}
            relation={relation}
            history={history}
            lost={lost}
            canFeedback={dbEnabled && saved}
            onFeedback={(rating, comment) =>
              saveFeedback({ play_id: playId, rating, comment: comment.trim() || null })
            }
            onClose={() => setShowReceipt(false)}
            onRestart={restart}
          />
        )}
        {showStats && <Stats onClose={() => setShowStats(false)} />}
      </div>
    </div>
  );
}