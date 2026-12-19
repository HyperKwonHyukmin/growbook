// 상태를 바꾸는 규칙은 모두 여기(순수 함수). 화면·저장과 분리해 테스트한다(tests/logic.test.ts).
import type { HabitStatus, State, Tx } from "./types";

export class RuleError extends Error {}

export const uid = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);

export const balanceOf = (s: State) => s.tx.reduce((a, t) => a + t.amount, 0);
export const xpOf = (s: State) => s.tx.reduce((a, t) => a + t.xp, 0);

/** 같은 버튼을 빠르게 두 번 눌러 생긴 중복을 막는다(같은 종류·같은 항목·3초 안). */
function isDuplicate(s: State, kind: Tx["kind"], label: string, at: string) {
  const t = Date.parse(at);
  return s.tx.some((x) => x.kind === kind && !x.reversed && x.label === label && Math.abs(Date.parse(x.at) - t) < 3000);
}

function checkLabel(label: string) {
  const v = label.trim();
  if (!v) throw new RuleError("무엇에 대한 것인지 적어 주세요.");
  return v;
}

/** 칭찬: 모은 별과 경험치가 같이 오른다. note 는 파트너가 아이에게 전하는 한마디. */
export function praise(s: State, at: string, label: string, points: number, note?: string): { state: State; tx: Tx } {
  const l = checkLabel(label);
  if (!Number.isInteger(points) || points < 1 || points > 50) throw new RuleError("칭찬 별은 1~50개로 줄 수 있어요.");
  if (isDuplicate(s, "praise", l, at)) throw new RuleError("방금 같은 칭찬을 줬어요. 두 번 눌린 것 같아요.");
  const tx: Tx = { id: uid(), at, kind: "praise", amount: points, xp: points, label: l, note: note?.trim() || undefined };
  return { state: { ...s, tx: [...s.tx, tx] }, tx };
}

/** 벌점: 모은 별만 줄인다. 0 아래로 내려가지 않고, 경험치(파트너의 성장)는 건드리지 않는다. */
export function penalize(s: State, at: string, label: string, points: number, note?: string): { state: State; tx: Tx; taken: number } {
  const l = checkLabel(label);
  if (!Number.isInteger(points) || points < 1 || points > 10) throw new RuleError("벌점은 1~10점으로 줄 수 있어요.");
  if (isDuplicate(s, "penalty", l, at)) throw new RuleError("방금 같은 벌점을 줬어요. 두 번 눌린 것 같아요.");
  const taken = Math.min(points, Math.max(0, balanceOf(s)));
  const tx: Tx = { id: uid(), at, kind: "penalty", amount: taken === 0 ? 0 : -taken, xp: 0, label: l, asked: points, note: note?.trim() || undefined };
  return { state: { ...s, tx: [...s.tx, tx] }, tx, taken };
}

/** 잘못 준 칭찬·벌점 취소: 원장에서 지우지 않고 반대 거래를 쓴다. 이미 써 버린 별이면 칭찬 취소를 막는다. */
export function reverseTx(s: State, at: string, txId: string): State {
  const t = s.tx.find((x) => x.id === txId);
  if (!t || (t.kind !== "praise" && t.kind !== "penalty")) throw new RuleError("취소할 기록을 찾지 못했어요.");
  if (t.reversed) throw new RuleError("이미 취소한 기록이에요.");
  if (t.kind === "praise" && balanceOf(s) - t.amount < 0)
    throw new RuleError("별이 " + (t.amount - balanceOf(s)) + "개 모자라 취소할 수 없어요. 이 별로 바꾼 보상을 먼저 취소하거나 그대로 두세요.");
  const rev: Tx = { id: uid(), at, kind: "reverse", amount: t.amount === 0 ? 0 : -t.amount, xp: t.xp === 0 ? 0 : -t.xp, label: t.label + " 취소", ref: t.id };
  return { ...s, tx: [...s.tx.map((x) => (x.id === t.id ? { ...x, reversed: true } : x)), rev] };
}

export function buy(s: State, at: string, rewardId: string): { state: State; purchaseId: string } {
  const r = s.rewards.find((x) => x.id === rewardId);
  if (!r) throw new RuleError("보상을 찾지 못했어요.");
  const bal = balanceOf(s);
  if (bal < r.cost) throw new RuleError("별이 " + (r.cost - bal) + "개 더 필요해요.");
  const purchaseId = uid();
  const tx: Tx = { id: uid(), at, kind: "purchase", amount: -r.cost, xp: 0, label: r.name, ref: purchaseId };
  const state: State = {
    ...s,
    tx: [...s.tx, tx],
    purchases: [...s.purchases, { id: purchaseId, rewardId: r.id, name: r.name, cost: r.cost, icon: r.icon, at, status: "pending" }],
  };
  return { state, purchaseId };
}

/** 아직 주지 않은 보상만 취소하고 별을 돌려준다. 이미 준 보상은 돌려받지 않는다. */
export function cancelPurchase(s: State, at: string, purchaseId: string): State {
  const p = s.purchases.find((x) => x.id === purchaseId);
  if (!p) throw new RuleError("보상 기록을 찾지 못했어요.");
  if (p.status !== "pending") throw new RuleError(p.status === "given" ? "이미 준 보상은 취소하지 않아요." : "이미 취소했어요.");
  const tx: Tx = { id: uid(), at, kind: "refund", amount: p.cost, xp: 0, label: p.name + " 취소", ref: p.id };
  return { ...s, tx: [...s.tx, tx], purchases: s.purchases.map((x) => (x.id === p.id ? { ...x, status: "cancelled", doneAt: at } : x)) };
}

export function givePurchase(s: State, at: string, purchaseId: string): State {
  return { ...s, purchases: s.purchases.map((x) => (x.id === purchaseId && x.status === "pending" ? { ...x, status: "given", doneAt: at } : x)) };
}

/** 습관 체크. null 이면 지운다. 습관은 별·경험치와 무관하다. */
export function setHabit(s: State, at: string, day: string, habitId: string, status: HabitStatus | null): State {
  const key = day + "|" + habitId;
  const logs = { ...s.logs };
  if (status === null) delete logs[key];
  else logs[key] = { status, at };
  return { ...s, logs };
}

/** 오래된 벌점은 메모를 지운다(항목 이름·점수만 남김). 부정적인 기록이 쌓이지 않게. */
export function pruneNotes(s: State, now: string, keepDays = 30): State {
  const cut = Date.parse(now) - keepDays * 864e5;
  let changed = false;
  const tx = s.tx.map((t) => {
    if (t.kind === "penalty" && t.note && Date.parse(t.at) < cut) {
      changed = true;
      const { note: _drop, ...rest } = t;
      return rest;
    }
    return t;
  });
  return changed ? { ...s, tx } : s;
}
