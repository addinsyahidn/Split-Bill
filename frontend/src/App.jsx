import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import { loadContent } from "./lib/content";
import { fillEvents } from "./data/generator";
import { isComplete } from "./data/scenarios";
import { newId, dbEnabled, savePlay, saveFeedback } from "./lib/api";
import ChatList from "./components/ChatList";
import Chat from "./components/Chat";
import Receipt from "./components/Receipt";
import Stats from "./components/Stats";
import Menu from "./components/Menu";
import { ClassroomBg, Scoreboard, TopBoard } from "./components/Classroom";
import {
  calcScore,
  recordScore,
  getScores,
  clearScores,
  getReceipts,
  saveReceipt,
  clearReceipts,
  getName,
  saveName,
  DEFAULT_NAME,
} from "./lib/scores";
import { getMode } from "./lib/modes";
import { getUnlockedBadges, checkBadges, clearBadges } from "./lib/achievements";
import { getPrefs, savePrefs, playSound } from "./lib/prefs";

const EMPTY_GAME = { generated: [], eventNo: 0, recent: [] };
const clamp = (n) => Math.max(0, Math.min(100, n));

const initGame = (content) =>
  fillEvents({ game: EMPTY_GAME, done: {}, flags: {}, ...content });

export default function App() {
  const [content, setContent] = useState(null); // { contacts, templates }
  const [game, setGame] = useState(null);
  const [screen, setScreen] = useState("menu"); // menu | game
  const [runKey, setRunKey] = useState(0); // 0 = belum pernah mulai
  const [canContinue, setCanContinue] = useState(false);
  const [name, setName] = useState(getName);
  const [mode, setMode] = useState("normal");
  const [activeMode, setActiveMode] = useState("normal");
  const [scores, setScores] = useState(getScores);
  const [receipts, setReceipts] = useState(getReceipts);
  const [badges, setBadges] = useState(getUnlockedBadges);
  const [prefs, setPrefs] = useState(getPrefs);

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.dark ? "dark" : "light";
  }, [prefs.dark]);

  useEffect(() => {
    let alive = true;
    loadContent().then((c) => {
      if (!alive) return;
      setContent(c);
    });
    return () => {
      alive = false;
    };
  }, []);

  function changeName(v) {
    setName(v);
    saveName(v);
  }

  function changePrefs(next) {
    setPrefs(next);
    savePrefs(next);
  }

  function newGame() {
    if (!content) return;
    setActiveMode(mode);
    setGame(initGame(content));
    setRunKey((k) => k + 1); // key baru = Game dipasang ulang dari nol
    setCanContinue(true);
    setScreen("game");
  }

  function toMenu({ finished } = {}) {
    if (finished) setCanContinue(false);
    setScreen("menu");
  }

  const handleScore = useCallback((entry) => {
    const rank = recordScore(entry);
    setScores(getScores());
    return rank;
  }, []);

  const handleSaveReceipt = useCallback((entry) => {
    setReceipts(saveReceipt(entry));
  }, []);

  const handleCheckBadges = useCallback((state) => {
    const newly = checkBadges(state);
    if (newly.length > 0) setBadges(getUnlockedBadges());
    return newly;
  }, []);

  function handleClearScores() {
    clearScores();
    setScores([]);
  }

  function handleClearReceipts() {
    clearReceipts();
    setReceipts([]);
  }

  function handleClearBadges() {
    clearBadges();
    setBadges([]);
  }

  const started = runKey > 0 && content && game;

  return (
    <>
      {screen === "menu" && (
        <div className="stage">
          <ClassroomBg />
          <TopBoard scores={scores} />
          <div className="phone">
            <Menu
              ready={Boolean(content)}
              name={name}
              onNameChange={changeName}
              mode={mode}
              onModeChange={setMode}
              scores={scores}
              receipts={receipts}
              badges={badges}
              prefs={prefs}
              onPrefsChange={changePrefs}
              canContinue={Boolean(started) && canContinue}
              onContinue={() => setScreen("game")}
              onNewGame={newGame}
              onClearScores={handleClearScores}
              onClearReceipts={handleClearReceipts}
              onClearBadges={handleClearBadges}
            />
          </div>
        </div>
      )}
      {started && (
        <Game
          key={runKey}
          hidden={screen !== "game"}
          content={content}
          game={game}
          setGame={setGame}
          mode={activeMode}
          sound={prefs.sound}
          playerName={name.trim() || DEFAULT_NAME}
          onScore={handleScore}
          onSaveReceipt={handleSaveReceipt}
          onCheckBadges={handleCheckBadges}
          onMenu={toMenu}
        />
      )}
    </>
  );
}

function Game({
  content,
  game,
  setGame,
  hidden,
  mode,
  sound,
  playerName,
  onScore,
  onSaveReceipt,
  onCheckBadges,
  onMenu,
}) {
  const { contacts, templates } = content;
  const modeCfg = getMode(mode);
  const [activeId, setActiveId] = useState(null);
  const [integrity, setIntegrity] = useState(modeCfg.start);
  const [relation, setRelation] = useState(modeCfg.start);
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
  const [result, setResult] = useState(null); // { score, rank, newBadges }
  const savedRef = useRef(false);
  const sessionBadgesRef = useRef([]);
  const [seen, setSeen] = useState({}); // idKejadian -> jumlah pesan yang sudah tampil
  const markSeen = useCallback(
    (id, n) => setSeen((m) => (m[id] === n ? m : { ...m, [id]: n })),
    []
  );

  const reachedMax = Boolean(modeCfg.maxDecisions && history.length >= modeCfg.maxDecisions);
  // Semua cerita sudah dimainkan sampai selesai
  const allStoriesDone =
    game.generated.length >= templates.length &&
    game.generated.every((s) => isComplete(s, done));
  const isFinished = Boolean(lost) || reachedMax || allStoriesDone;

  function handleChoose(scene, choice) {
    const ni = clamp(integrity + choice.integrity);
    const nr = clamp(relation + choice.relation);
    const picks = done[scene.id] || [];
    const title = scene.title + (picks.length > 0 ? " (lanjutan)" : "");
    const nextLost = ni === 0 || nr === 0 ? { integrity: ni === 0, relation: nr === 0 } : null;

    setIntegrity(ni);
    setRelation(nr);
    if (choice.flag) setFlags((f) => ({ ...f, [choice.flag]: true }));
    setDone((d) => ({ ...d, [scene.id]: [...(d[scene.id] || []), choice] }));
    setHistory((h) => [...h, { title, choice }]);
    setLast({ title, choice });
    if (nextLost) setLost(nextLost);

    playSound("send", sound);
    const newly = onCheckBadges({
      integrity: ni,
      relation: nr,
      decisions: history.length + 1,
      lost: Boolean(nextLost),
      mode,
      finished: false,
    });
    if (newly.length > 0) sessionBadgesRef.current = [...sessionBadgesRef.current, ...newly];
  }

  function openReceipt() {
    setShowReceipt(true);
    playSound(lost ? "lose" : "win", sound);

    const score = calcScore({
      integrity,
      relation,
      decisions: history.length,
      lost: Boolean(lost),
      mode,
    });
    const now = Date.now();
    const rank = onScore({
      id: playId,
      name: playerName,
      mode,
      score,
      integrity,
      relation,
      decisions: history.length,
      lost: Boolean(lost),
      date: now,
    });
    onSaveReceipt({
      id: playId,
      name: playerName,
      mode,
      score,
      integrity,
      relation,
      decisions: history.length,
      lost: Boolean(lost),
      date: now,
      history: history.slice(-12).map((h) => ({
        title: h.title,
        integrity: h.choice.integrity,
        relation: h.choice.relation,
        feedback: h.choice.feedback,
      })),
    });

    const newly = onCheckBadges({
      integrity,
      relation,
      decisions: history.length,
      lost: Boolean(lost),
      mode,
      finished: true,
    });
    const allNew = [...sessionBadgesRef.current, ...newly];
    sessionBadgesRef.current = [];
    setResult({ score, rank, newBadges: allNew });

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
    if (isFinished && !autoShown) {
      setAutoShown(true);
      openReceipt();
      return;
    }
    setGame((g) => fillEvents({ game: g, done, flags, contacts, templates }));
  }

  function restart() {
    setActiveId(null);
    setIntegrity(modeCfg.start);
    setRelation(modeCfg.start);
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
    setResult(null);
    savedRef.current = false;
    sessionBadgesRef.current = [];
  }

  const contact = contacts.find((c) => c.id === activeId);

  return (
    <div className="stage" hidden={hidden}>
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
            maxDecisions={modeCfg.maxDecisions}
            canEnd={history.length >= modeCfg.minEnd}
            onReceipt={openReceipt}
            onStats={() => setShowStats(true)}
            onMenu={() => onMenu({ finished: isFinished })}
            playerName={playerName}
          />
        )}

        {showReceipt && (
          <Receipt
            integrity={integrity}
            relation={relation}
            history={history}
            lost={lost}
            final={isFinished}
            mode={mode}
            playerName={playerName}
            result={result}
            canFeedback={dbEnabled && saved}
            onFeedback={(rating, comment) =>
              saveFeedback({ play_id: playId, rating, comment: comment.trim() || null })
            }
            onClose={() => setShowReceipt(false)}
            onRestart={restart}
            onMenu={() => onMenu({ finished: isFinished })}
          />
        )}
        {showStats && <Stats onClose={() => setShowStats(false)} />}
      </div>
    </div>
  );
}
