// 화면 확인용 예시 기록(실제 데이터 아님). scripts/shots.mjs 가 브라우저에 넣는다.
import { freshState } from "../src/lib/defaults.ts";
import { buy, penalize, praise, setHabit } from "../src/lib/logic.ts";
import { addDays, dayKey } from "../src/lib/date.ts";

export const KEY = "growbook-v2";

/** now: 화면에 고정할 '지금'(ms). 아침 8시 30분으로 두면 아침 판이 맨 위에 온다. */
export function sample(now = Date.now()) {
  const at = (minAgo) => new Date(now - minAgo * 60000).toISOString();
  const today = dayKey(new Date(now));
  let s = { ...freshState(), onboarded: true, childName: "하늘" };
  s.partner = { baseId: 172, picks: {}, since: at(60 * 24 * 12) };
  const items = [["스스로 공부 시작하기", 2], ["어려운 문제에 끝까지 도전하기", 3], ["엄마 아빠 일을 먼저 돕기", 2], ["새로운 것에 도전하기", 3]];
  for (let d = 12; d >= 1; d--) for (const [i, [l, p]] of items.entries()) if ((d + i) % 2 === 0) s = praise(s, at(d * 1440 + i * 7), l, p).state;
  // 지난 2주 습관 기록(가끔 빠뜨리고 가끔 쉼)
  for (let d = 14; d >= 1; d--) {
    const day = addDays(today, -d);
    s.habits.forEach((h, i) => {
      if (i === 2 || (d * 7 + i) % 6 !== 0) s = setHabit(s, at(d * 1440), day, h.id, (d + i) % 9 === 0 ? "rest" : "done");
    });
  }
  s.habits.slice(0, 3).forEach((h, i) => (s = setHabit(s, at(30 - i * 5), today, h.id, "done")));
  s.habits = s.habits.map((h) => (h.name === "장난감 정리하기" ? { ...h, graduatedAt: addDays(today, -3) } : h));
  s = penalize(s, at(1440 + 200), "영상 시간 넘김", 2, "한 편 더 보겠다고 함").state;
  s = praise(s, at(20), "스스로 계획한 일 해내기", 2).state;
  s.goalRewardId = s.rewards.find((r) => r.cost === 50).id;
  s = buy(s, at(200), s.rewards.find((r) => r.cost === 15).id).state;
  return s;
}
