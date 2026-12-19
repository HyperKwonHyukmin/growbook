import test from "node:test";
import assert from "node:assert/strict";
import { freshState } from "../src/lib/defaults.ts";
import { balanceOf, praise, setHabit } from "../src/lib/logic.ts";
import { merge3 } from "../src/lib/merge.ts";
import type { State } from "../src/lib/types.ts";

const T0 = Date.parse("2026-12-19T01:00:00Z");
const at = (sec: number) => new Date(T0 + sec * 1000).toISOString();
const base = (): State => ({ ...freshState(), onboarded: true, childName: "하늘" });

test("병합: 두 기기가 따로 준 칭찬은 둘 다 남는다", () => {
  const b = base();
  const mine = praise(b, at(0), "양치", 2).state;
  const theirs = praise(b, at(5), "정리", 3).state;
  const m = merge3(b, mine, theirs) as State;
  assert.equal(m.tx.length, 2);
  assert.equal(balanceOf(m), 5);
  assert.deepEqual(m.tx.map((t) => t.label), ["정리", "양치"]); // 서버 순서 뒤에 이 기기 것
});

test("병합: 서로 다른 습관 체크는 둘 다, 같은 칸은 이 기기 쪽", () => {
  const b = base();
  const [h1, h2] = b.habits;
  const mine = setHabit(setHabit(b, at(0), "2026-12-19", h1.id, "done"), at(1), "2026-12-19", h2.id, "rest");
  const theirs = setHabit(b, at(2), "2026-12-19", h2.id, "done");
  const m = merge3(b, mine, theirs) as State;
  assert.equal(m.logs["2026-12-19|" + h1.id].status, "done");
  assert.equal(m.logs["2026-12-19|" + h2.id].status, "rest");
});

test("병합: 이 기기에서 지운 항목은 지우고, 서버에서 고친 항목은 살린다", () => {
  const b = base();
  const [r1, r2] = b.rewards;
  const mine = { ...b, rewards: b.rewards.filter((r) => r.id !== r1.id && r.id !== r2.id) };
  const theirs = { ...b, rewards: b.rewards.map((r) => (r.id === r2.id ? { ...r, cost: r.cost + 5 } : r)) };
  const m = merge3(b, mine, theirs) as State;
  assert.ok(!m.rewards.some((r) => r.id === r1.id));
  assert.equal(m.rewards.find((r) => r.id === r2.id)?.cost, r2.cost + 5);
});

test("병합: 이 기기가 안 바꿨으면 서버 기록 그대로, 서버가 안 바뀌었으면 이 기기 기록 그대로", () => {
  const b = base();
  const changed = { ...b, childName: "바다" };
  assert.equal(merge3(b, b, changed), changed);
  assert.equal(merge3(b, changed, b), changed);
  assert.equal((merge3(b, changed, { ...b, childName: "산" }) as State).childName, "바다");
});
