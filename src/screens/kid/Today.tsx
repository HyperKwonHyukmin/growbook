import { useEffect, useRef, useState } from "react";
import { Moon } from "lucide-react";
import { toggleHabit } from "../../actions";
import { dayKey, SLOT_KO, SLOTS, slotNow } from "../../lib/date";
import { xpOf } from "../../lib/logic";
import { growthOf } from "../../lib/pokemon";
import { sayToday } from "../../lib/say";
import { habitsFor, statusOf } from "../../lib/stats";
import { useStore } from "../../lib/store";
import type { Habit, HabitStatus, Slot } from "../../lib/types";
import type { Go } from "../../routes";
import { PokeImg, Sheet, StageArt } from "../../ui";
import { KidHead, tiltOf } from "./parts";

/** 날짜와 시간대가 바뀌면 화면도 따라 바뀌게 30초마다 본다. */
function useClock() {
  const [t, setT] = useState(() => ({ day: dayKey(), slot: slotNow() }));
  useEffect(() => {
    const id = setInterval(() => {
      const n = { day: dayKey(), slot: slotNow() };
      setT((p) => (p.day === n.day && p.slot === n.slot ? p : n));
    }, 30000);
    return () => clearInterval(id);
  }, []);
  return t;
}

function HabitCell({ h, status, pop, onTap, onHold }: { h: Habit; status: HabitStatus | null; pop: boolean; onTap: () => void; onHold: () => void }) {
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const start = () => {
    held.current = false;
    timer.current = window.setTimeout(() => {
      held.current = true;
      onHold();
    }, 550);
  };
  const end = () => window.clearTimeout(timer.current);
  const state = status === "done" ? "했어요" : status === "rest" ? "오늘은 쉬어요" : "아직 안 했어요";
  return (
    <button
      className={"cell" + (status ? " is-" + status : "")}
      aria-pressed={status === "done"}
      aria-label={h.name + ", " + state}
      onPointerDown={start}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "r" || e.key === "R") onHold();
      }}
      onClick={() => {
        if (held.current) {
          held.current = false;
          return;
        }
        onTap();
      }}
    >
      <span className="slot">
        {status === "rest" ? (
          <span className="rest-mark">
            <Moon size={30} strokeWidth={2.4} aria-hidden />
            쉬는 날
          </span>
        ) : (
          <PokeImg id={h.pokeId} size={96} shadow={status !== "done"} sticker={status === "done"} className={pop ? "pop" : ""} style={status === "done" ? { rotate: tiltOf(h.id) + "deg" } : undefined} />
        )}
      </span>
      <span className="cell-name">{h.name}</span>
    </button>
  );
}

export function Today({ go }: { go: Go }) {
  const s = useStore();
  const { day, slot } = useClock();
  const [just, setJust] = useState<string | null>(null);
  const [hop, setHop] = useState(false);
  const [restFor, setRestFor] = useState<Habit | null>(null);
  const xp = xpOf(s);
  const g = s.partner ? growthOf(s.partner, xp) : null;
  const list = habitsFor(s, day);
  const order: Slot[] = [slot, ...SLOTS.filter((x) => x !== slot)];
  const say = sayToday(s, day, slot, g, xp);

  const tap = (h: Habit) => {
    const st = statusOf(s, day, h.id);
    if (st === "done") {
      toggleHabit(day, h.id, null);
      return;
    }
    if (toggleHabit(day, h.id, "done")) {
      setJust(h.id);
      setHop(true);
      window.setTimeout(() => setHop(false), 520);
    }
  };

  const group = (sl: Slot) => list.filter((h) => h.slot === sl);
  const countOf = (sl: Slot) => {
    const hs = group(sl);
    const rest = hs.filter((h) => statusOf(s, day, h.id) === "rest").length;
    return { done: hs.filter((h) => statusOf(s, day, h.id) === "done").length, total: hs.length - rest };
  };
  const restStatus = restFor ? statusOf(s, day, restFor.id) : null;

  return (
    <div className="kid-page">
      <KidHead title={(s.childName || "우리") + "의 칭찬판"} go={go} />

      <div className="buddy">
        <button className={"buddy-art" + (hop ? " hop" : "")} onClick={() => go("friend")} aria-label="내 친구 보기">
          {g && <StageArt stage={g.current} size={150} sticker />}
        </button>
        <p className="bubble" role="status">
          <span>{say.text}</span>
        </p>
      </div>

      {list.length === 0 && (
        <section className="board">
          <h2>오늘은 할 일이 없어요</h2>
          <p className="board-note">푹 쉬고 신나게 놀아요.</p>
        </section>
      )}

      {order.map((sl, i) => {
        const hs = group(sl);
        if (hs.length === 0) return null;
        const c = countOf(sl);
        return (
          <section key={sl} className={"board" + (i === 0 ? " is-now" : " is-later")}>
            <header className="board-head">
              <h2>{SLOT_KO[sl]}에 할 일</h2>
              <span className="count" aria-label={c.total + "개 가운데 " + c.done + "개 했어요"}>
                {c.done} / {c.total}
              </span>
            </header>
            <div className="grid">
              {hs.map((h) => (
                <HabitCell key={h.id} h={h} status={statusOf(s, day, h.id)} pop={just === h.id} onTap={() => tap(h)} onHold={() => setRestFor(h)} />
              ))}
            </div>
          </section>
        );
      })}

      {list.length > 0 && <p className="on-blue-note">칸을 길게 누르면 ‘오늘은 쉬기’를 고를 수 있어요.</p>}

      {s.rules.length > 0 && (
        <section className="board promises">
          <h2>우리 집 약속</h2>
          <ol>
            {s.rules.map((r) => (
              <li key={r.id}>{r.text}</li>
            ))}
          </ol>
        </section>
      )}

      <Sheet open={!!restFor} onClose={() => setRestFor(null)} title={restFor?.name ?? ""}>
        {restFor && (
          <div className="stack">
            <p className="hint">{restStatus === "rest" ? "오늘은 쉬기로 했어요." : "오늘 이 일을 쉬면, 해야 할 일에서 빠져요."}</p>
            <button
              className="btn yellow block"
              onClick={() => {
                toggleHabit(day, restFor.id, restStatus === "rest" ? null : "rest");
                setRestFor(null);
              }}
            >
              {restStatus === "rest" ? "쉬기 취소" : "오늘은 쉬기"}
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
