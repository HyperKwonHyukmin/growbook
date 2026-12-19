import test from "node:test";
import assert from "node:assert/strict";
import { freshState } from "../src/lib/defaults.ts";
import { balanceOf, buy, cancelPurchase, givePurchase, penalize, praise, pruneNotes, reverseTx, RuleError, setHabit, xpOf } from "../src/lib/logic.ts";
import { addDays, dayKey, slotNow } from "../src/lib/date.ts";
import { dayProgress, graduationReady, habitsFor, streak } from "../src/lib/stats.ts";

const T0 = Date.parse("2026-12-19T01:00:00Z");
const at = (sec: number) => new Date(T0 + sec * 1000).toISOString();

test("칭찬: 모은 별과 경험치가 같이 오르고, 3초 안의 같은 칭찬은 막는다", () => {
  let s = freshState();
  s = praise(s, at(0), "책 읽기", 3, " 끝까지 읽었네 ").state;
  assert.equal(balanceOf(s), 3);
  assert.equal(xpOf(s), 3);
  assert.equal(s.tx[0].note, "끝까지 읽었네");
  assert.throws(() => praise(s, at(2), "책 읽기", 3), RuleError);
  s = praise(s, at(4), "책 읽기", 3).state;
  assert.equal(balanceOf(s), 6);
  assert.throws(() => praise(s, at(10), "x", 0), RuleError);
  assert.throws(() => praise(s, at(10), "x", 51), RuleError);
  assert.throws(() => praise(s, at(10), "  ", 2), RuleError);
});

test("벌점: 모은 별만 줄고 경험치는 그대로다", () => {
  let s = freshState();
  s = praise(s, at(0), "도전", 10).state;
  const r = penalize(s, at(10), "때리기", 3, "동생을 밀침");
  assert.equal(r.taken, 3);
  assert.equal(balanceOf(r.state), 7);
  assert.equal(xpOf(r.state), 10);
});

test("벌점: 모은 별이 0 아래로 내려가지 않는다", () => {
  let s = freshState();
  s = praise(s, at(0), "도전", 2).state;
  const a = penalize(s, at(10), "던지기", 5);
  assert.equal(a.taken, 2);
  assert.equal(balanceOf(a.state), 0);
  assert.equal(a.tx.asked, 5);
  const b = penalize(a.state, at(20), "때리기", 3);
  assert.equal(b.taken, 0);
  assert.equal(balanceOf(b.state), 0);
  assert.equal(b.state.tx.length, 3, "별이 없어도 기록은 남는다");
  assert.equal(xpOf(b.state), 2);
});

test("벌점: 1~10점만 받고, 3초 안의 같은 벌점은 막는다", () => {
  let s = praise(freshState(), at(0), "도전", 30).state;
  assert.throws(() => penalize(s, at(5), "x", 11), RuleError);
  assert.throws(() => penalize(s, at(5), "x", 0), RuleError);
  s = penalize(s, at(5), "던지기", 2).state;
  assert.throws(() => penalize(s, at(6), "던지기", 2), RuleError);
});

test("칭찬 취소: 반대 거래를 쓰고, 이미 쓴 별이면 막는다", () => {
  let s = freshState();
  const a = praise(s, at(0), "도전", 20);
  s = a.state;
  const b = praise(s, at(10), "돕기", 2);
  s = reverseTx(b.state, at(20), b.tx.id);
  assert.equal(balanceOf(s), 20);
  assert.equal(xpOf(s), 20);
  assert.equal(s.tx.length, 3);
  assert.throws(() => reverseTx(s, at(30), b.tx.id), RuleError);
  s = buy(s, at(40), s.rewards.find((r) => r.cost === 15)!.id).state;
  assert.throws(() => reverseTx(s, at(50), a.tx.id), /모자라/);
});

test("벌점 취소: 실제로 빠진 만큼만 돌아온다", () => {
  let s = praise(freshState(), at(0), "도전", 2).state;
  const p = penalize(s, at(10), "던지기", 5);
  s = reverseTx(p.state, at(20), p.tx.id);
  assert.equal(balanceOf(s), 2);
  assert.equal(xpOf(s), 2);
});

test("보상: 별이 모자라면 막고, 안 준 보상은 취소하면 별이 돌아온다", () => {
  let s = freshState();
  const snack = s.rewards.find((r) => r.cost === 15)!;
  assert.throws(() => buy(s, at(0), snack.id), /15개 더/);
  s = praise(s, at(0), "도전", 20).state;
  const b = buy(s, at(10), snack.id);
  assert.equal(balanceOf(b.state), 5);
  assert.equal(xpOf(b.state), 20, "보상으로 바꿔도 경험치는 그대로");
  const c = cancelPurchase(b.state, at(20), b.purchaseId);
  assert.equal(balanceOf(c), 20);
  const g = givePurchase(b.state, at(20), b.purchaseId);
  assert.throws(() => cancelPurchase(g, at(30), b.purchaseId), /이미 준/);
});

test("습관: 했어요·쉬기·지우기, 별과 무관하다", () => {
  let s = freshState();
  const day = "2026-12-18"; // 금요일
  const list = habitsFor(s, day);
  s = setHabit(s, at(0), day, list[0].id, "done");
  s = setHabit(s, at(0), day, list[1].id, "rest");
  assert.deepEqual(dayProgress(s, day), { total: list.length - 1, done: 1 });
  s = setHabit(s, at(0), day, list[0].id, null);
  assert.equal(dayProgress(s, day).done, 0);
  assert.equal(balanceOf(s), 0);
});

test("30일 지난 벌점은 메모만 지우고, 칭찬 한마디는 남긴다", () => {
  let s = praise(freshState(), at(0), "도전", 10, "멋졌어").state;
  s = penalize(s, at(10), "던지기", 2, "컵을 던짐").state;
  const kept = pruneNotes(s, at(29 * 86400));
  assert.equal(kept, s);
  const pruned = pruneNotes(s, at(31 * 86400));
  assert.equal(pruned.tx[1].note, undefined);
  assert.equal(pruned.tx[1].label, "던지기");
  assert.equal(pruned.tx[1].amount, -2);
  assert.equal(pruned.tx[0].note, "멋졌어");
});

test("졸업 추천: 어제까지 14일 동안 90% 넘게 했을 때만", () => {
  let s = freshState();
  const today = "2026-12-19";
  const h = s.habits[0];
  for (let i = 1; i <= 14; i++) if (i !== 5) s = setHabit(s, at(0), addDays(today, -i), h.id, "done");
  assert.equal(graduationReady(s, h, today), true);
  assert.equal(streak(s, h, today), 4);
  s = setHabit(s, at(0), addDays(today, -6), h.id, null);
  s = setHabit(s, at(0), addDays(today, -7), h.id, null);
  assert.equal(graduationReady(s, h, today), false);
});

test("시간대: 12시 전 아침, 18시 전 오후, 그 뒤 저녁(한국 시간)", () => {
  assert.equal(slotNow(new Date("2026-12-19T11:59:00+09:00")), "morning");
  assert.equal(slotNow(new Date("2026-12-19T12:00:00+09:00")), "afternoon");
  assert.equal(slotNow(new Date("2026-12-19T17:59:00+09:00")), "afternoon");
  assert.equal(slotNow(new Date("2026-12-19T18:00:00+09:00")), "evening");
  assert.equal(slotNow(new Date("2026-12-19T00:30:00+09:00")), "morning");
  assert.equal(dayKey(new Date("2026-12-18T15:30:00Z")), "2026-12-19");
});
