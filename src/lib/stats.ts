import { addDays, weekday } from "./date.ts";
import type { Habit, State } from "./types";

export const habitsFor = (s: State, day: string) =>
  s.habits.filter((h) => !h.graduatedAt && h.days.includes(weekday(day))).sort((a, b) => a.order - b.order);

export const statusOf = (s: State, day: string, habitId: string) => s.logs[day + "|" + habitId]?.status ?? null;

/** 그날의 진행: 쉬는 일은 해야 할 일에서 뺀다. */
export function dayProgress(s: State, day: string) {
  const list = habitsFor(s, day);
  let done = 0, rest = 0;
  for (const h of list) {
    const st = statusOf(s, day, h.id);
    if (st === "done") done++;
    else if (st === "rest") rest++;
  }
  return { total: list.length - rest, done };
}

/** endDay 까지 n일 동안의 완료율. 쉰 날·해당 요일이 아닌 날은 빼고 센다. */
export function habitRate(s: State, h: Habit, endDay: string, n = 7) {
  let due = 0, done = 0;
  for (let i = 0; i < n; i++) {
    const d = addDays(endDay, -i);
    if (!h.days.includes(weekday(d))) continue;
    const st = statusOf(s, d, h.id);
    if (st === "rest") continue;
    due++;
    if (st === "done") done++;
  }
  return { due, done, rate: due ? done / due : null };
}

/** 졸업 추천: 어제까지 14일 동안 해야 할 날이 10번 이상이고 90% 이상 했을 때. 추천만 하고 졸업은 부모가 누른다. */
export function graduationReady(s: State, h: Habit, today: string) {
  if (h.graduatedAt) return false;
  const r = habitRate(s, h, addDays(today, -1), 14);
  return r.due >= 10 && (r.rate ?? 0) >= 0.9;
}

/** 이어서 한 날 수. 오늘 아직 안 한 것은 끊긴 것으로 보지 않는다. 부모 기록에만 보여 준다. */
export function streak(s: State, h: Habit, today: string) {
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const d = addDays(today, -i);
    if (!h.days.includes(weekday(d))) continue;
    const st = statusOf(s, d, h.id);
    if (st === "rest") continue;
    if (st === "done") n++;
    else if (i === 0) continue;
    else break;
  }
  return n;
}

/** 그날 받은 별과 빠진 별(취소한 것은 빼고, 보상으로 바꾼 것은 세지 않는다). */
export function starsOn(s: State, day: string, dayOf: (iso: string) => string) {
  let plus = 0, minus = 0;
  for (const t of s.tx) {
    if (t.reversed || dayOf(t.at) !== day) continue;
    if (t.kind === "praise") plus += t.amount;
    else if (t.kind === "penalty") minus += -t.amount;
  }
  return { plus, minus };
}
