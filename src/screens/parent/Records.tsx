import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toggleHabit } from "../../actions";
import { addDays, dayKey, dayLabel, relDay, SLOT_KO, SLOTS, WEEKDAY_KO, weekday } from "../../lib/date";
import { dayProgress, graduationReady, habitsFor, starsOn, statusOf, streak } from "../../lib/stats";
import { run, useStore } from "../../lib/store";
import type { Habit } from "../../lib/types";
import { Empty, Seg } from "../../ui";
import { TxList } from "./TxList";

export function Records() {
  const s = useStore();
  const [view, setView] = useState<"day" | "week">("day");
  const today = dayKey();
  const [day, setDay] = useState(today);

  return (
    <div className="p-page">
      <Seg label="기록 범위" value={view} onChange={setView} items={[["day", "하루"], ["week", "이번 주"]]} />
      {view === "day" ? dayView() : weekView()}
    </div>
  );

  function dayView() {
    const list = habitsFor(s, day);
    const p = dayProgress(s, day);
    const st = starsOn(s, day, dayKey);
    const tx = s.tx.filter((t) => dayKey(t.at) === day);
    return (
      <>
        <div className="day-nav">
          <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="전날">
            <ChevronLeft size={22} />
          </button>
          <h2>
            {relDay(day)}
            {day === today || day === addDays(today, -1) ? <small>{dayLabel(day)}</small> : null}
          </h2>
          <button className="icon-btn" onClick={() => setDay(addDays(day, 1))} disabled={day >= today} aria-label="다음 날">
            <ChevronRight size={22} />
          </button>
        </div>
        <dl className="sum">
          <div>
            <dt>습관</dt>
            <dd>
              {p.done} / {p.total}
            </dd>
          </div>
          <div>
            <dt>받은 별</dt>
            <dd>+{st.plus}</dd>
          </div>
          <div>
            <dt>빠진 별</dt>
            <dd>{st.minus ? "−" + st.minus : "0"}</dd>
          </div>
        </dl>

        <section className="card">
          <header className="card-head">
            <h2>습관</h2>
          </header>
          {list.length === 0 ? (
            <Empty>이날은 할 일이 없었어요.</Empty>
          ) : (
            SLOTS.map((sl) => {
              const hs = list.filter((h) => h.slot === sl);
              if (hs.length === 0) return null;
              return (
                <div key={sl} className="slot-block">
                  <h3>{SLOT_KO[sl]}</h3>
                  <ul className="habit-rows">
                    {hs.map((h) => {
                      const cur = statusOf(s, day, h.id);
                      return (
                        <li key={h.id}>
                          <span>{h.name}</span>
                          <div className="mini-seg" role="group" aria-label={h.name}>
                            <button aria-pressed={cur === "done"} className={cur === "done" ? "on" : ""} onClick={() => toggleHabit(day, h.id, cur === "done" ? null : "done")}>
                              했어요
                            </button>
                            <button aria-pressed={cur === "rest"} className={cur === "rest" ? "on" : ""} onClick={() => toggleHabit(day, h.id, cur === "rest" ? null : "rest")}>
                              쉬기
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </section>

        <section className="card">
          <header className="card-head">
            <h2>별 기록</h2>
          </header>
          <TxList list={tx} empty="이날은 별 기록이 없어요." />
        </section>
      </>
    );
  }

  function weekView() {
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
    const habits = s.habits.filter((h) => !h.graduatedAt).sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || a.order - b.order);
    const graduate = (h: Habit) => run((x) => ({ ...x, habits: x.habits.map((y) => (y.id === h.id ? { ...y, graduatedAt: today } : y)) }), "‘" + h.name + "’ 졸업장을 줬어요. ‘내 친구’에서 볼 수 있어요.", { tone: "star" });
    return (
      <>
        <section className="card">
          <header className="card-head">
            <h2>지난 7일</h2>
          </header>
          <table className="week">
            <thead>
              <tr>
                <th scope="col">날</th>
                <th scope="col">습관</th>
                <th scope="col">받은 별</th>
                <th scope="col">빠진 별</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const p = dayProgress(s, d);
                const st = starsOn(s, d, dayKey);
                const [, m, dd] = d.split("-").map(Number);
                return (
                  <tr key={d} className={d === today ? "is-today" : ""}>
                    <th scope="row">
                      {m}/{dd} {WEEKDAY_KO[weekday(d)]}
                    </th>
                    <td>
                      {p.done} / {p.total}
                    </td>
                    <td>{st.plus ? "+" + st.plus : "0"}</td>
                    <td>{st.minus ? "−" + st.minus : "0"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="card">
          <header className="card-head">
            <h2>습관별</h2>
          </header>
          {habits.length === 0 ? (
            <Empty>진행 중인 습관이 없어요.</Empty>
          ) : (
            <ul className="habit-week">
              {habits.map((h) => {
                const run7 = streak(s, h, today);
                const ready = graduationReady(s, h, today);
                return (
                  <li key={h.id}>
                    <div className="hw-top">
                      <b>{h.name}</b>
                      <small>{run7 > 1 ? run7 + "번 이어서" : ""}</small>
                    </div>
                    <div className="marks" aria-hidden>
                      {days.map((d) => {
                        const due = h.days.includes(weekday(d));
                        const st = statusOf(s, d, h.id);
                        return <i key={d} className={!due ? "off" : st === "done" ? "done" : st === "rest" ? "rest" : ""} title={WEEKDAY_KO[weekday(d)]} />;
                      })}
                    </div>
                    {ready && (
                      <div className="grad">
                        <span>2주 동안 거의 매일 했어요. 졸업시켜도 좋아요.</span>
                        <button className="btn yellow small" onClick={() => graduate(h)}>
                          졸업장 주기
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="legend">
            <i className="done" /> 했어요 <i className="rest" /> 쉬기 <i /> 안 함 <i className="off" /> 해당 없는 요일
          </p>
        </section>
      </>
    );
  }
}
