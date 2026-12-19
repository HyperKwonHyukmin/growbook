// 화면 여러 곳에서 쓰는 동작. 진화 축하처럼 상태 변화 앞뒤를 비교해야 하는 것도 여기서.
import { useSyncExternalStore } from "react";
import { nowIso } from "./lib/date";
import { buy, cancelPurchase, penalize, praise, reverseTx, setHabit, xpOf } from "./lib/logic";
import { growthOf, monName, type Stage } from "./lib/pokemon";
import { getState, run } from "./lib/store";
import type { HabitStatus } from "./lib/types";

let celebrate: { from: Stage; to: Stage } | null = null;
const subs = new Set<() => void>();
export const useCelebrate = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => celebrate);
export function closeCelebrate() {
  celebrate = null;
  subs.forEach((f) => f());
}

function growthNow() {
  const s = getState();
  return s.partner ? growthOf(s.partner, xpOf(s)) : null;
}

const buzz = (ms: number) => typeof navigator !== "undefined" && navigator.vibrate?.(ms);

/** 앞뒤 단계를 비교해 자랐으면 축하 화면을 띄운다. */
function withGrowth(fn: () => boolean) {
  const before = growthNow();
  const ok = fn();
  const after = growthNow();
  if (ok && before && after && after.index > before.index) {
    celebrate = { from: before.current, to: after.current };
    subs.forEach((f) => f());
  }
  return ok;
}

export function givePraise(label: string, points: number, note?: string) {
  return withGrowth(() => {
    let txId = "";
    const ok = run(
      (s) => {
        const r = praise(s, nowIso(), label, points, note);
        txId = r.tx.id;
        return r.state;
      },
      "별 " + points + "개를 줬어요 · " + label.trim(),
      { tone: "star", undo: (s) => reverseTx(s, nowIso(), txId) },
    );
    if (ok) buzz(18);
    return ok;
  });
}

export function givePenalty(label: string, points: number, note?: string) {
  let txId = "";
  let taken = 0;
  // 결과 문구가 '실제로 빠진 별 수'에 달려 있어 먼저 계산해 본다(상태는 run 안에서만 바꾼다).
  try {
    taken = penalize(getState(), nowIso(), label, points, note).taken;
  } catch {
    /* 오류는 아래 run 이 알림으로 보여 준다 */
  }
  return run(
    (s) => {
      const r = penalize(s, nowIso(), label, points, note);
      txId = r.tx.id;
      return r.state;
    },
    taken > 0 ? "별 " + taken + "개를 뺐어요 · " + label.trim() : "모은 별이 없어 기록만 남겼어요 · " + label.trim(),
    { undo: (s) => reverseTx(s, nowIso(), txId) },
  );
}

/** 칭찬·벌점 기록 취소(기록 화면에서). */
export const cancelTx = (txId: string) => run((s) => reverseTx(s, nowIso(), txId), "취소했어요");

export function toggleHabit(day: string, habitId: string, status: HabitStatus | null) {
  const ok = run((s) => setHabit(s, nowIso(), day, habitId, status));
  if (ok && status === "done") buzz(12);
  return ok;
}

export function redeem(rewardId: string) {
  let pid = "";
  return run(
    (s) => {
      const r = buy(s, nowIso(), rewardId);
      pid = r.purchaseId;
      return r.state;
    },
    "보상으로 바꿨어요. 주고 나서 ‘줬어요’를 눌러 주세요.",
    { tone: "star", undo: (s) => cancelPurchase(s, nowIso(), pid) },
  );
}

/** 갈래 진화에서 아이가 고른 모습으로 자란다. */
export function chooseBranch(from: number, to: number) {
  return withGrowth(() => run((s) => (s.partner ? { ...s, partner: { ...s.partner, picks: { ...s.partner.picks, [from]: to } } } : s), monName(to) + " 모습으로 자라요!", { tone: "star" }));
}
